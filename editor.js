import { logOut } from './auth.js'
import { supabase } from './client.js'

const id = window.location.hash.slice(1)
export const $ = (id) => document.getElementById(id)

const h1 = document.querySelector('h1')

// nav
$('back').addEventListener('click', () => (document.location = 'index.html'))

// load
async function getProject(id) {
    const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .single()

    if (error) {
        console.error(error)
        alert('Could not open project: ' + error.message)
        return null
    }
    return data
}

if (!id) {
    document.location = 'index.html'
}

const project = await getProject(id)
if (!project) {
    document.location = 'index.html'
}

h1.textContent = project.name

// editor 
const editor = new toastui.Editor({
    el: $('editor'),
    height: 'calc(100vh - 6rem)',
    initialEditType: 'wysiwyg',
    previewStyle: 'vertical',
    hideModeSwitch: true,
    initialValue: project.content,
    usageStatistics: false,
})

// autosave
let timer
let unsaved = false

async function save() {
    const { error } = await supabase
        .from('projects')
        .update({ content: editor.getMarkdown() })
        .eq('id', id)

    if (error) {
        console.error(error)
        return
    }
    unsaved = false
}

editor.on('change', () => {
    unsaved = true
    clearTimeout(timer)
    timer = setTimeout(save, 1000)
})

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && unsaved) {
        clearTimeout(timer)
        save()
    }
})