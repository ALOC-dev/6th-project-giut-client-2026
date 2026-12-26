import { act, renderHook } from '@testing-library/react-native';

import { useProfilePhoto } from '../useProfilePhoto';

const ORIGINAL = 'https://cdn.giut.store/profiles/old.jpg';
const PICKED = 'file:///photos/picked.jpg';
const UPLOADED = 'https://cdn.giut.store/profiles/new.jpg';

async function setup(originalUrl: string | null = ORIGINAL) {
  const upload = jest.fn().mockResolvedValue(UPLOADED);
  const { result } = await renderHook(() => useProfilePhoto(originalUrl, upload));
  return { result, upload };
}

describe('useProfilePhoto', () => {
  it('sends the original address without uploading when the photo is not changed', async () => {
    const { result, upload } = await setup();

    expect(result.current.changed).toBe(false);
    expect(result.current.preview).toBe(ORIGINAL);
    await expect(result.current.resolveUrl()).resolves.toBe(ORIGINAL);
    expect(upload).not.toHaveBeenCalled();
  });

  it('only previews a picked photo until saving', async () => {
    const { result, upload } = await setup();

    await act(async () => result.current.select(PICKED));

    expect(result.current.changed).toBe(true);
    expect(result.current.preview).toBe(PICKED);
    // 고르기만 해서는 올리지 않아요
    expect(upload).not.toHaveBeenCalled();
  });

  it('uploads the picked photo when saving and sends the uploaded address', async () => {
    const { result, upload } = await setup();
    await act(async () => result.current.select(PICKED));

    await expect(result.current.resolveUrl()).resolves.toBe(UPLOADED);
    expect(upload).toHaveBeenCalledWith(PICKED);
  });

  it('uploads only the last photo after changing it several times', async () => {
    const { result, upload } = await setup();
    await act(async () => result.current.select('file:///photos/a.jpg'));
    await act(async () => result.current.select('file:///photos/b.jpg'));
    await act(async () => result.current.select(PICKED));

    await result.current.resolveUrl();

    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledWith(PICKED);
  });

  it('does not upload again when saving is retried after the upload succeeded', async () => {
    const { result, upload } = await setup();
    await act(async () => result.current.select(PICKED));

    await result.current.resolveUrl(); // 올리기 성공, 저장은 실패했다고 쳐요
    await expect(result.current.resolveUrl()).resolves.toBe(UPLOADED);

    expect(upload).toHaveBeenCalledTimes(1);
  });

  it('uploads again when another photo is picked after an upload', async () => {
    const { result, upload } = await setup();
    await act(async () => result.current.select(PICKED));
    await result.current.resolveUrl();

    await act(async () => result.current.select('file:///photos/other.jpg'));
    await result.current.resolveUrl();

    expect(upload).toHaveBeenCalledTimes(2);
    expect(upload).toHaveBeenLastCalledWith('file:///photos/other.jpg');
  });

  it('passes an upload failure through and tries again next time', async () => {
    const { result, upload } = await setup();
    upload.mockRejectedValueOnce(new Error('429'));
    await act(async () => result.current.select(PICKED));

    await expect(result.current.resolveUrl()).rejects.toThrow('429');
    await expect(result.current.resolveUrl()).resolves.toBe(UPLOADED);
    expect(upload).toHaveBeenCalledTimes(2);
  });
});
