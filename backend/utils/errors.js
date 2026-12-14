// An error whose message is safe to show to the user (bad input, not found, not allowed…)
class HttpError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; this.expose = true; }
}
// Wraps an async route handler so thrown errors reach the error handler
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { HttpError, asyncHandler };
