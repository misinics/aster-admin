export const queryKeys = {
  stores: {
    root: ["stores"] as const,
    page: (params: unknown) => [...queryKeys.stores.root, "page", params] as const
  }
};
