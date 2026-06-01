document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm')
    const registerForm = document.getElementById('registerForm')
    const tabs = document.querySelectorAll('.tab')
    const storageKey = 'authToken'
    const userKey = 'authUser'

    if (sessionStorage.getItem(storageKey)) {
        window.location.href = '../dashboardPage/index.html'
        return
    }

    function switchTab(target) {
        tabs.forEach(tab => {
            const panel = document.getElementById(tab.dataset.target + 'Form')
            if (tab.dataset.target === target) {
                tab.classList.add('active')
                panel.classList.add('active')
            } else {
                tab.classList.remove('active')
                panel.classList.remove('active')
            }
        })
    }

    tabs.forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.target))
    })

    function showError(form, msg) {
        let el = form.querySelector('.error')
        if (!el) {
            el = document.createElement('div')
            el.className = 'error'
            form.appendChild(el)
        }
        el.textContent = msg
    }

    function getAuthToken(result) {
        if (!result) return null
        return result.token || result.accessToken || result.data?.token || result.data?.accessToken || null
    }

    async function apiFetch(path, body) {
        try {
            const response = await fetch(path, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            })
            if (!response.ok) throw new Error('Network error')
            return await response.json()
        } catch (err) {
            return new Promise((resolve, reject) => {
                setTimeout(() => {
                    if (path.includes('login')) {
                        if (body.email && body.email.includes('fail')) reject({ message: 'Email hoặc mật khẩu không đúng' })
                        else {
                            const safeEmail = (body.email || 'user').replace(/[^a-zA-Z0-9]/g, '')
                            const token = `mock-token-${safeEmail}-${Date.now()}`
                            resolve({ ok: true, token, user: { email: body.email } })
                        }
                    } else if (path.includes('register')) {
                        if (body.email && body.email.includes('exists')) reject({ message: 'Email đã tồn tại' })
                        else resolve({ ok: true, id: Date.now(), email: body.email })
                    } else reject({ message: 'Unknown endpoint' })
                }, 600)
            })
        }
    }

    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault()
        const email = document.getElementById('loginEmail').value.trim()
        const password = document.getElementById('loginPassword').value
        if (!email || !password) {
            showError(loginForm, 'Vui lòng nhập đầy đủ email và mật khẩu')
            return
        }

        try {
            const result = await apiFetch('/auth/login', { email, password })
            const token = getAuthToken(result)
            if (!token) throw new Error('Không nhận được token đăng nhập')
            sessionStorage.setItem(storageKey, token)
            sessionStorage.setItem(userKey, result.user?.email || email)
            window.location.href = '../dashboardPage/index.html'
        } catch (error) {
            showError(loginForm, error.message || 'Đã xảy ra lỗi đăng nhập')
        }
    })

    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault()
        const email = document.getElementById('regEmail').value.trim()
        const password = document.getElementById('regPassword').value
        if (!email || !password) {
            showError(registerForm, 'Vui lòng nhập đầy đủ email và mật khẩu')
            return
        }

        try {
            await apiFetch('/auth/register', { email, password })
            alert('Đăng ký thành công! Vui lòng đăng nhập để tiếp tục.')
            switchTab('login')
        } catch (error) {
            showError(registerForm, error.message || 'Đã xảy ra lỗi đăng ký')
        }
    })
})
