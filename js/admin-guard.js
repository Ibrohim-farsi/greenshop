(function () {
    'use strict';

    const currentUserData = sessionStorage.getItem("greenshop_currentUser");
    const user = currentUserData ? JSON.parse(currentUserData) : null;

    if (!user || user.role !== 'admin') {
        alert("Access Denied. You must be an administrator to view this page.");
        window.location.href = "index.html";
    }
})();