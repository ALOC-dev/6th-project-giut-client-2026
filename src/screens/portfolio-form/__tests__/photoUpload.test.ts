import { resolvePhotoUrls } from '../photoUpload';

const urlOf = (localUri: string) => localUri.replace('file:///', 'https://cdn.giut.store/');

describe('resolvePhotoUrls', () => {
  it('uploads every photo and keeps the picked order', async () => {
    const upload = jest.fn(async (localUri: string) => urlOf(localUri));

    await expect(
      resolvePhotoUrls(['file:///a.jpg', 'file:///b.jpg'], new Map(), upload),
    ).resolves.toEqual(['https://cdn.giut.store/a.jpg', 'https://cdn.giut.store/b.jpg']);
    expect(upload).toHaveBeenCalledTimes(2);
  });

  it('returns nothing for no photos', async () => {
    const upload = jest.fn();

    await expect(resolvePhotoUrls([], new Map(), upload)).resolves.toEqual([]);
    expect(upload).not.toHaveBeenCalled();
  });

  it('does not upload a photo again on retry, even after another one failed', async () => {
    const uploaded = new Map<string, string>();
    const upload = jest.fn(async (localUri: string) => {
      if (localUri === 'file:///b.jpg') throw new Error('429');
      return urlOf(localUri);
    });

    await expect(
      resolvePhotoUrls(['file:///a.jpg', 'file:///b.jpg'], uploaded, upload),
    ).rejects.toThrow('429');

    // 실패한 사진만 다시 올려요
    upload.mockImplementation(async (localUri: string) => urlOf(localUri));
    await expect(
      resolvePhotoUrls(['file:///a.jpg', 'file:///b.jpg'], uploaded, upload),
    ).resolves.toEqual(['https://cdn.giut.store/a.jpg', 'https://cdn.giut.store/b.jpg']);
    expect(upload.mock.calls.map(([uri]) => uri)).toEqual([
      'file:///a.jpg',
      'file:///b.jpg',
      'file:///b.jpg',
    ]);
  });

  it('keeps photos that were already uploaded and only uploads new ones', async () => {
    const upload = jest.fn(async (localUri: string) => urlOf(localUri));

    await expect(
      resolvePhotoUrls(['https://cdn.giut.store/old.jpg', 'file:///new.jpg'], new Map(), upload),
    ).resolves.toEqual(['https://cdn.giut.store/old.jpg', 'https://cdn.giut.store/new.jpg']);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledWith('file:///new.jpg');
  });
});
