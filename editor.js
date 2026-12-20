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
const dialogEditor = document.createElement('button');
dialogEditor.type = 'button';
dialogEditor.className = 'toastui-editor-toolbar-icons dialogue-toolbar-button';

const img = document.createElement('img');
img.src = './assets/button/quote.svg';
img.alt = 'Dialog Quote';
img.className = 'dialogue-toolbar-icon';
dialogEditor.appendChild(img);


const editor = new toastui.Editor({
    el: $('editor'),
    height: 'calc(100vh - 6rem)',
    initialEditType: 'wysiwyg',
    previewStyle: 'vertical',
    hideModeSwitch: true,
    initialValue: project.content,
    theme: 'dark',
    usageStatistics: false,
    toolbarItems: [
    ['heading', 'bold', 'italic', 'strike'],
    ['hr', {
        name: 'Dialogue',
        tooltip: 'Dialogue Block',
        el: dialogEditor
      }],
      
    ['ul', 'ol', 'task'],
    ]
})

editor.addCommand('wysiwyg', 'dialog', (payload, state, dispatch) => {
  const { schema, tr } = state;

  const name = schema.nodes.paragraph.create(null, schema.text('CHARACTER'));
  //const break = schema.nodes
  const line = schema.nodes.paragraph.create(null, schema.text('Dialog text'));
  const block = schema.nodes.blockQuote.create(null, [name, line]);

  dispatch(tr.replaceSelectionWith(block));
  return true;
});

dialogEditor.addEventListener('click', () => {
  editor.exec('dialog');
  editor.focus();
});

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