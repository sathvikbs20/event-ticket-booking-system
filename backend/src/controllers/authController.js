/**
 * HTTP request handlers for authentication endpoints.
 */
export function createAuthController(authService) {
  return {
    register: async (req, res, next) => {
      try {
        const result = await authService.register(req.body || {});
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    },

    login: async (req, res, next) => {
      try {
        const result = await authService.login(req.body || {});
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    me: (req, res, next) => {
      try {
        const user = authService.getProfile(req.user.id);
        res.status(200).json({ user });
      } catch (err) {
        next(err);
      }
    },
  };
}
