import './auth.js'
import { supabase } from './client.js'

export { supabase }

export const $ = (id) => document.getElementById(id)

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