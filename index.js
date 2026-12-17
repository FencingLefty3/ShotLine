import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { logIn, logOut } from './auth.js'

export const supabase = createClient(
  'https://xdxnxijvcjivvncilntc.supabase.co',
  'sb_publishable_IaE77GeXlMUjY5Th0Z3K2A_wa8Qo8I0' 
);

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
    card.className = 'projectCard'
    card.dataset.id = project.id
    name.textContent = project.name
    card.append(name)

    projectHolder.append(card)
}

loadProjects()
//user handler

const ICONS = {
  loggedOut: 'assets/log-out.svg',
  loggedIn:  'assets/log-in.svg',
};

const accountIcon = $('accountIcon')
function updateAccountIcon(session) {
    accountIcon.src = session ? ICONS.loggedIn : ICONS.loggedIn.loggedOut
}

supabase.auth.onAuthStateChange((event, session) => {
    updateAccountIcon(session)

    if (session) {
        loadProjects()
    } else {
        projectHolder.innerHTML = '';
        logIn()
    }
})