/**
 * @typedef {Object} Profile
 * @property {string} id
 * @property {string} email
 * @property {string} username
 * @property {string} created_at
 */

/**
 * @typedef {Object} Project
 * @property {string} id
 * @property {string} name
 * @property {string|null} description
 * @property {string} leader_id
 * @property {string} created_at
 */

/**
 * @typedef {Object} ProjectMember
 * @property {string} project_id
 * @property {string} user_id
 * @property {'leader'|'member'} role
 * @property {Profile} [profile]
 */

/**
 * @typedef {Object} Group
 * @property {string} id
 * @property {string} project_id
 * @property {string} name
 * @property {string} leader_id
 * @property {string} created_at
 * @property {Profile} [leader]
 * @property {GroupMember[]} [members]
 */

/**
 * @typedef {Object} GroupMember
 * @property {string} group_id
 * @property {string} user_id
 * @property {Profile} [profile]
 */

/**
 * @typedef {Object} Task
 * @property {string} id
 * @property {string} project_id
 * @property {string} title
 * @property {number} order_index
 * @property {string|null} assigned_group_id
 * @property {string|null} assigned_user_id
 * @property {boolean} is_complete
 * @property {string|null} completed_at
 * @property {string} created_at
 * @property {Group} [assigned_group]
 * @property {Profile} [assigned_user]
 */

/**
 * @typedef {Object} Invitation
 * @property {string} id
 * @property {string} project_id
 * @property {string} invited_by
 * @property {string} invitee_id
 * @property {'pending'|'accepted'|'declined'} status
 * @property {string} created_at
 * @property {Project} [project]
 * @property {Profile} [inviter]
 */

/**
 * @typedef {Object} GroupLocation
 * @property {string} id
 * @property {string} project_id
 * @property {string} user_id
 * @property {number} lat
 * @property {number} lng
 * @property {string} updated_at
 * @property {Profile} [profile]
 * @property {Group} [group]
 */

export {};
