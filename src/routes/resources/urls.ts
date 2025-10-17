import { config } from "../../domain/token/key";

export function buildContentUrl({ key }: { key: string }) {
  const conentUrl: string = config.userUploadUrl;
  return `${conentUrl}/${key}`;
}
