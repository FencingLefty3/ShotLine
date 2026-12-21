
import { initAuth } from './auth.js'
import { supabase } from './client.js'

export { supabase }

export const $ = (id) => document.getElementById(id)

const authDialog = $('auth')
initAuth()

const proDialog = $('createProject')
const form = proDialog.querySelector('form')
const nameInput = form.querySelector('input')
const projectHolder = $('projectHolder')

//dialog nav
$('add').addEventListener('click', () => (proDialog.showModal()))
proDialog.addEventListener("click", (event) => {
  if (event.target === proDialog) {
    proDialog.close();
  }
});
$('cancel').addEventListener('click', () => proDialog.close())

$('accountDlg').addEventListener("click", (event) => {
  if (event.target === $('accountDlg')) {
    $('accountDlg').close();
  }
});
$('logOut').addEventListener('click', async () => { if (confirm('Log out?')) await supabase.auth.signOut(); })


//project create
form.addEventListener('submit', async (e) => {
    e.preventDefault()

    const name = nameInput.value.trim()
    if (!name) return

    const { data, error } = await supabase
        .from('projects')
        .insert({ name })
        .select()
        .single();

    if (error) {
        console.error(error)
        alert('Could not create project: ', error)
    }

    proDialog.close()
    renderProject(data)
})

//project load
async function loadProjects() {
    const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false })

    if (error) return console.error(error)
    projectHolder.innerHTML = ''
    data.forEach(renderProject)
}

const menu = document.createElement('div')
menu.id = 'cardMenu'
menu.hidden = true
menu.innerHTML = `
    <button type="button" data-action="rename">Rename</button>
     <button type="button" data-action="delete">Delete</button>
`

document.body.append(menu)

let menuTarget = null

function openMenu(anchor, target) {
    menuTarget = target
    menu.hidden = false
    const r = anchor.getBoundingClientRect()
    menu.style.top = `${r.bottom + window.scrollY + 4}px`
    menu.style.left = `${r.right + window.scrollX - menu.offsetWidth}px`
}

document.addEventListener('click', () => (menu.hidden = true))
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') menu.hidden = true
})

menu.addEventListener('click', async (e) => {
    const action = e.target.dataset.action
    if (!action || !menuTarget) return

    const { project, card, nameEl } = menuTarget
    menu.hidden = true

    if (action === 'rename') {
        const current = nameEl.textContent
        const name = prompt('New name:', current)?.trim()
        if (!name || name === current) return

        const { data, error } = await supabase
            .from('projects')
            .update({ name })
            .eq('id', project.id)
            .select()
            .single()

        if (error) return alert('Could not rename: ' + error.message)
        nameEl.textContent = data.name
    } 

    if (action === 'delete') {
        if (!confirm(`Delete "${nameEl.textContent}"? This cannot be undone.`)) return

        const { error } = await supabase
            .from('projects')
            .delete()
            .eq('id', project.id)

        if (error) return alert('Could not delete: ' + error.message)
        card.remove()
    }
})

function renderProject(project) {
    const card = document.createElement('div')
    const name = document.createElement('p')
    const edit = document.createElement('img')
    card.className = 'projectCard'
    card.dataset.id = project.id
    name.textContent = project.name
    edit.src = 'assets/button/ellipsis-vertical.svg'
    card.append(name, edit)

    card.addEventListener('click', (e) => {
        
        document.location = `./editor.html?id=${project.id}`
    })

    edit.addEventListener('click', (e) => {
        e.stopPropagation()
        openMenu(edit, { project, card, nameEl: name })
    })

    projectHolder.append(card)
}

//user handler

const ICONS = {
  loggedOut: 'assets/button/circle-user-round.svg',
  loggedIn:  'assets/button/log-in.svg',
};

const accountIcon = $('accountIcon')

function updateAccountIcon(session) {
    accountIcon.src = session ? ICONS.loggedOut : ICONS.loggedIn
    accountIcon.alt = session ? "Account Info" : "Account LogIn"
    accountIcon.title = session? "View Account Info" : "Log-in to account"
}

const { data: { user }, error } = await supabase.auth.getUser();

if (user) {
  const username = user.user_metadata.username;
  const email = user.email
  $('username').textContent = username
  $('email').textContent = email
}

const accountBtn = $('account')
accountBtn.addEventListener('click', async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    $('accountDlg').showModal()
  } else {
    authDialog.showModal();
  }
});

supabase.auth.onAuthStateChange((event, session) => {
    updateAccountIcon(session)

    if (session) {
        loadProjects()
    } else {
        projectHolder.innerHTML = '';
        $('auth').showModal()
    }
})