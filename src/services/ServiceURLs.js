// Every API address the web app calls (added to API_BASE_URL in APIServices.js)
export const API_ENDPOINTS = {
  LOGIN: '/Authentication/Login',

  SESSION_REFRESH: '/session/refresh',
  CHANGE_PASSWORD: '/session/change-password',

  GETROLES: '/Role/GetRoles',
  GETALLMENUS: '/Role/GetAllMenus',
  GETMYMENUS: '/Role/GetMyMenus',

  GETALLUSERS: '/User/GetAllUsers',
  CREATEUSER: '/User/CreateUser',
  UPDATEUSERSTATUS: '/User/UpdateUserStatus',
  RESETPASSWORD: '/User/ResetPassword',

  WORKS_LOAD: '/works/load',
  WORKS_SYNC: '/works/sync',
  WORKS_PROPOSALS: '/works/proposals',
  WORKS_PROPOSAL: '/works/proposal',
  WORKS_PROPOSAL_HISTORY: '/works/proposal/history',
  WORKS_RESET: '/works/reset',
};