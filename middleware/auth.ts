export default defineNuxtRouteMiddleware(async (to, _from) => {
  const { fetchUser } = useDirectusAuth();
  const user = useDirectusUser();

  if (!user.value) {
    try {
      await fetchUser();
    } catch (e) {
      return navigateTo('/login');
    }
  }

  if (!user.value) {
    return navigateTo('/login');
  }
});
