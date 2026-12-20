import { initAuth, logOut } from './auth.js'
import { supabase } from './client.js'

export { supabase }

export const $ = (id) => document.getElementById(id)

const proDialog = $('createProject')
const form = proDialog.querySelector('form')
const nameInput = form.querySelector('input')
const projectHolder = $('projectHolder')
initAuth()

//dialog nav
$('add').addEventListener('click', () => (proDialog.showModal()))
proDialog.addEventListener("click", (event) => {
  if (event.target === proDialog) {
    proDialog.close();
  }
});
$('cancel').addEventListener('click', () => proDialog.close())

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
        if (e.target != edit) {
            document.location = `./editor.html?id=${project.id}`
        }
    })

    projectHolder.append(card)
}

//user handler

const ICONS = {
  loggedOut: 'assets/button/log-out.svg',
  loggedIn:  'assets/button/log-in.svg',
};

const accountIcon = $('accountIcon')
const accountBtn = $('account')
function updateAccountIcon(session) {
    accountIcon.src = session ? ICONS.loggedOut : ICONS.loggedIn
    accountIcon.alt = session ? "Account LogOut" : "Account LogIn"
    accountIcon.title = session? "Log-out of account" : "Log-in to account"
}

accountBtn.addEventListener('click', async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    if (confirm('Log out?')) logOut();
  } else {
    $('auth').showModal();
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