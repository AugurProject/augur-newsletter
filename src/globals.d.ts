declare namespace App {
  interface Locals {
    admin?: { id: number; email: string };
  }
}

// eslint-disable-next-line no-var
declare var __signInLimit: ((key: string, now?: number) => boolean) | undefined;
