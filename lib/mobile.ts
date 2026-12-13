// Visibility rules shared by all mobile routes
export const openBranch = {
  OR: [{ status: "active" }, { status: null }],
  hotels: { is_online: true },
};
export const listed = { is_online: true, is_available: true };
export const isUuid = (v: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
