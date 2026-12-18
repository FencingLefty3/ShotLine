import { supabase } from './client.js'

const $ = (id) => document.getElementById(id)

export function initAuth() {
const authDialog = $('auth')
const loginForm  = $('login')
const signupForm = $('signup')
const loginMsg   = $('loginMsg')
const signUpMsg  = $('signUpMsg')

//auth nav
$('toLogin').addEventListener('click', () => {
    loginForm.style.display = 'flex'
    signupForm.style.display = 'none'
})
$('toSignUp').addEventListener('click', () => {
    loginForm.style.display = 'none'
    signupForm.style.display = 'flex'
})

// login

async function logIn(e) {
    e.preventDefault()
    loginMsg.textContent = ''

    const { error } = await supabase.auth.signInWithPassword({
        email: $('loginEmail').value.trim(),
        password: $('loginPassword').value,
    })

    if (error) {
        loginMsg.textContent = error.message
        return
    }
    loginForm.reset()
    authDialog.close()
}

loginForm.addEventListener('submit', async (e) => {
    logIn(e)
})

// signup

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault()
    signUpMsg.textContent = ''

    const { data, error } = await supabase.auth.signUp({
        email: $('SignUpEmail').value.trim(),
        password: $('SignUpPassword').value,
        options: {
            data: { username: $('SignUpUsername').value.trim() },
        }
    })

    if (error) {
        signUpMsg.textContent = error.message
        return
    }

    signupForm.reset()
    authDialog.close()

    const { err } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
    })

    if (err) {
        loginForm.showModal()
    }
})

}

// logout
export async function logOut() {
    const { error } = await supabase.auth.signOut({ scope: 'local' })
}