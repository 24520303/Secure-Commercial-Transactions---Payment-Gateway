document.addEventListener('DOMContentLoaded', () => {
    const storageKey = 'authToken'
    const userKey = 'authUser'
    const token = sessionStorage.getItem(storageKey)
    const userEmail = sessionStorage.getItem(userKey)

    if (!token) {
        window.location.href = '../loginPage/index.html'
        return
    }

    document.getElementById('userEmail').textContent = userEmail || 'Người dùng'
    document.getElementById('userToken').textContent = token

    document.getElementById('logoutBtn').addEventListener('click', () => {
        sessionStorage.removeItem(storageKey)
        sessionStorage.removeItem(userKey)
        window.location.href = '../loginPage/index.html'
    })
})
