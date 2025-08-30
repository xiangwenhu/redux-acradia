export function pickData<T extends Object>(obj: T): Partial<T> {
  const result: Partial<T> = {};

  Object.keys(obj).forEach((key) => {
    const value = obj[key as keyof T];
    if (typeof value !== "function") {
      result[key as keyof T] = value;
    }

  })
  return result
}

export function buildActionType(namespace: string, type: string) {
  return namespace ? `${namespace}/${type}` : type;
}