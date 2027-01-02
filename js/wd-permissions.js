/* Permission list for admin and developer panels.
   The developer sets which permissions each role has in the developer panel.
   The developer always has every permission. */
(function () {
  'use strict';

  window.WD_PERMISSIONS = [
    { key: 'analytics', label: 'See performance analytics' },
    { key: 'vendors_view', label: 'See businesses' },
    { key: 'vendors_edit', label: 'Edit businesses' },
    { key: 'vendors_delete', label: 'Delete businesses' },
    { key: 'venues_view', label: 'See properties' },
    { key: 'venues_edit', label: 'Edit properties' },
    { key: 'venues_delete', label: 'Delete properties' },
    { key: 'messages_view', label: 'See messages' },
    { key: 'messages_reply', label: 'Reply to messages' },
    { key: 'guests_view', label: 'See guests' },
    { key: 'plans_view', label: 'See plans and payments' },
    { key: 'plans_manage', label: 'Activate and cancel plans' },
    { key: 'reviews_view', label: 'See reviews' },
    { key: 'reviews_edit', label: 'Approve, edit and delete reviews' },
    { key: 'users_manage', label: 'See users and change their role' }
  ];

  /* Default permissions for the admin role. Used by upgrade-9.sql too. */
  window.WD_ADMIN_DEFAULT_PERMISSIONS = window.WD_PERMISSIONS
    .map(function (p) { return p.key; })
    .filter(function (k) { return k !== 'users_manage'; });

  window.WD_can = function (permissions, key) {
    if (!permissions) return false;
    if (permissions.indexOf('*') !== -1) return true;
    return permissions.indexOf(key) !== -1;
  };
})();
