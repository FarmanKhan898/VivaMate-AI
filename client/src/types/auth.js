/**
 * @typedef {Object} AuthUser
 * @property {string} [id]
 * @property {string} [name]
 * @property {string} [email]
 * @property {string} [role]
 */

/**
 * @typedef {Object} AuthResponse
 * @property {string} token
 * @property {AuthUser} user
 */

/**
 * @typedef {Object} AuthSession
 * @property {string} token
 * @property {AuthUser | null} user
 * @property {boolean} isAuthenticated
 */

export {};
