import { File } from 'expo-file-system';
import { ImageManipulator } from 'expo-image-manipulator';

import { apiClient } from '../../client';
import { requestPresignedUrl } from '../uploadApi';
import {
  ImageTooLargeError,
  ImageUploadFailedError,
  MAX_UPLOAD_FILE_SIZE,
  uploadImage,
} from '../uploadImage';

jest.mock('../../client', () => ({
  apiClient: { post: jest.fn() },
}));

// 네이티브 모듈은 테스트에서 돌지 않아서, 압축과 파일 업로드를 흉내 내요
const mockSaveAsync = jest.fn();
const mockImageRelease = jest.fn();
const mockContextRelease = jest.fn();
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: jest.fn(() => ({
      renderAsync: jest.fn(async () => ({ saveAsync: mockSaveAsync, release: mockImageRelease })),
      release: mockContextRelease,
    })),
  },
}));

const mockFile = { size: 0, exists: true, upload: jest.fn(), delete: jest.fn() };
jest.mock('expo-file-system', () => ({
  UploadType: { BINARY_CONTENT: 0 },
  File: jest.fn(() => mockFile),
}));

const mockedPost = apiClient.post as jest.Mock;
const mockedManipulate = ImageManipulator.manipulate as jest.Mock;
const MockedFile = File as unknown as jest.Mock;

const presigned = {
  uploadUrl: 'https://s3.example.com/put?signature=abc',
  imageUrl: 'https://cdn.giut.store/profiles/a.jpg',
  expiresInSeconds: 300,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockSaveAsync.mockResolvedValue({
    uri: 'file:///cache/compressed.jpg',
    width: 1080,
    height: 1080,
  });
  mockFile.size = 812345;
  mockFile.exists = true;
  mockFile.upload.mockResolvedValue({ status: 200, body: '', headers: {} });
  mockedPost.mockResolvedValue({ data: presigned });
});

describe('requestPresignedUrl', () => {
  it('asks the server for an upload address', async () => {
    const request = {
      purpose: 'PROFILE' as const,
      contentType: 'image/jpeg' as const,
      fileSize: 10,
    };

    await expect(requestPresignedUrl(request)).resolves.toEqual(presigned);
    expect(mockedPost).toHaveBeenCalledWith('/api/uploads/presigned-url', request);
  });
});

describe('uploadImage', () => {
  it('compresses, gets an upload address, puts the file to S3 and returns the image url', async () => {
    await expect(uploadImage('file:///photos/picked.heic', 'PROFILE')).resolves.toBe(
      presigned.imageUrl,
    );

    // 프로필 사진은 긴 쪽 1080px, JPEG로 줄여요
    expect(mockedManipulate).toHaveBeenCalledWith('file:///photos/picked.heic', {
      maxWidth: 1080,
      maxHeight: 1080,
    });
    expect(mockSaveAsync).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.8 });
    expect(mockImageRelease).toHaveBeenCalled();
    expect(mockContextRelease).toHaveBeenCalled();

    // 압축한 파일의 크기로 주소를 받아요
    expect(MockedFile).toHaveBeenCalledWith('file:///cache/compressed.jpg');
    expect(mockedPost).toHaveBeenCalledWith('/api/uploads/presigned-url', {
      purpose: 'PROFILE',
      contentType: 'image/jpeg',
      fileSize: 812345,
    });

    // S3에는 받은 uploadUrl로, 같은 Content-Type으로 올려요 (Authorization 헤더 없음)
    expect(mockFile.upload).toHaveBeenCalledWith(presigned.uploadUrl, {
      httpMethod: 'PUT',
      uploadType: 0,
      headers: { 'Content-Type': 'image/jpeg' },
    });
  });

  it('keeps portfolio photos larger than profile photos', async () => {
    await uploadImage('file:///photos/picked.jpg', 'PORTFOLIO');

    expect(mockedManipulate).toHaveBeenCalledWith('file:///photos/picked.jpg', {
      maxWidth: 1600,
      maxHeight: 1600,
    });
    expect(mockedPost.mock.calls[0][1]).toMatchObject({ purpose: 'PORTFOLIO' });
  });

  it('does not ask for an upload address when the compressed photo is still too large', async () => {
    mockFile.size = MAX_UPLOAD_FILE_SIZE + 1;

    await expect(uploadImage('file:///photos/huge.jpg', 'PORTFOLIO')).rejects.toBeInstanceOf(
      ImageTooLargeError,
    );
    // 주소를 받으면 하루 횟수가 줄어서, 너무 크면 아예 요청하지 않아요
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('does not return the image url when S3 rejects the upload', async () => {
    mockFile.upload.mockResolvedValue({ status: 403, body: 'AccessDenied', headers: {} });

    const upload = uploadImage('file:///photos/picked.jpg', 'PROFILE');

    await expect(upload).rejects.toBeInstanceOf(ImageUploadFailedError);
    await expect(upload).rejects.toMatchObject({ status: 403 });
  });

  it('does not upload when the server refuses to give an upload address', async () => {
    mockedPost.mockRejectedValue(new Error('429'));

    await expect(uploadImage('file:///photos/picked.jpg', 'PROFILE')).rejects.toThrow('429');
    expect(mockFile.upload).not.toHaveBeenCalled();
  });

  describe('removes the compressed file from the cache', () => {
    it('after a successful upload', async () => {
      await uploadImage('file:///photos/picked.jpg', 'PROFILE');

      expect(mockFile.delete).toHaveBeenCalledTimes(1);
      // 올린 다음에 지워요
      expect(mockFile.upload.mock.invocationCallOrder[0]).toBeLessThan(
        mockFile.delete.mock.invocationCallOrder[0],
      );
    });

    it('when the photo is too large', async () => {
      mockFile.size = MAX_UPLOAD_FILE_SIZE + 1;

      await expect(uploadImage('file:///photos/huge.jpg', 'PROFILE')).rejects.toBeInstanceOf(
        ImageTooLargeError,
      );
      expect(mockFile.delete).toHaveBeenCalledTimes(1);
    });

    it('when the server refuses to give an upload address', async () => {
      mockedPost.mockRejectedValue(new Error('429'));

      await expect(uploadImage('file:///photos/picked.jpg', 'PROFILE')).rejects.toThrow('429');
      expect(mockFile.delete).toHaveBeenCalledTimes(1);
    });

    it('when S3 rejects the upload', async () => {
      mockFile.upload.mockResolvedValue({ status: 403, body: 'AccessDenied', headers: {} });

      await expect(uploadImage('file:///photos/picked.jpg', 'PROFILE')).rejects.toBeInstanceOf(
        ImageUploadFailedError,
      );
      expect(mockFile.delete).toHaveBeenCalledTimes(1);
    });

    it('keeps the upload result when deleting fails', async () => {
      mockFile.delete.mockImplementation(() => {
        throw new Error('cannot delete');
      });

      await expect(uploadImage('file:///photos/picked.jpg', 'PROFILE')).resolves.toBe(
        presigned.imageUrl,
      );
    });

    it('does not delete a file that is already gone', async () => {
      mockFile.exists = false;

      await uploadImage('file:///photos/picked.jpg', 'PROFILE');

      expect(mockFile.delete).not.toHaveBeenCalled();
    });
  });
});
