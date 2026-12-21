import { logOut } from './auth.js'
import { supabase } from './client.js'

const urlParams = new URLSearchParams(window.location.search)
const id = urlParams.get('id')

export const $ = (id) => document.getElementById(id)
const hash = (hash) => {
    window.location.hash = hash
}

const h1 = document.querySelector('h1')
const status = $('status')

// nav
$('back').addEventListener('click', () => (document.location = 'index.html'))

$('fileBtn').addEventListener('click', () => hash('editor'))
$('dialogBtn').addEventListener('click', () => hash('dialog'))
$('settingBtn').addEventListener('click', () => hash('setting'))

function hashRender() {
    const hashId = window.location.hash.slice(1)

    if (hashId == 'dialog') {
        $('editor').hidden = true
        $('dialog').hidden = false
        $('setting').hidden = true
    } else if (hashId == 'setting') {
        $('editor').hidden = true
        $('dialog').hidden = true
        $('setting').hidden = false
    } else {
        $('editor').hidden = false
        $('dialog').hidden = true
        $('setting').hidden = true
    }
    return hashId
}

window.addEventListener('hashchange', () => {
    hashRender()
    renderDialog()
})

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
const dialogEditor = document.createElement('button')
dialogEditor.type = 'button';
dialogEditor.className = 'toastui-editor-toolbar-icons dialogue-toolbar-button';

const img = document.createElement('img');
img.src = './assets/button/quote.svg';
img.alt = 'Dialog Quote';
img.className = 'dialogue-toolbar-icon';
dialogEditor.appendChild(img);


const editor = new toastui.Editor({
    el: $('editor'),
    //height: 'auto',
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
    status.textContent = 'Saving...'
    const { error } = await supabase
        .from('projects')
        .update({ content: editor.getMarkdown() })
        .eq('id', id)

    if (error) {
        console.error(error)
        return
    }
    unsaved = false
    setTimeout(() => {
        status.textContent = 'Saved'
    }, 2000);

}

editor.on('change', () => {
    unsaved = true
    status.textContent = 'Unsaved Changes'
    renderDialog()
    renderSetting()
    clearTimeout(timer)
    timer = setTimeout(save, 1000)
})

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && unsaved) {
        clearTimeout(timer)
        save()
    }
})

//dialog
const chars = []

function selectedChar(char) {
    console.log('test')
    $('dialogContents').querySelectorAll('blockquote').forEach(b => {
        console.log(b)
        b.hidden = b.dataset.char !== char
    });
}

function renderDialog() {
    const text = editor.getHTML()
    const parser = new DOMParser()
    const dialog = $('dialogContents')

    const doc = parser.parseFromString(text, 'text/html')
    const quotes = Array.from(doc.querySelectorAll('blockquote'))

    dialog.replaceChildren()
    chars.length = 0
    for (let i = 0; i < quotes.length; i++) {
        const el = quotes[i]
        const h1 = el.querySelector('strong')
        const p  = el.querySelector('p')
        const char = h1?.textContent ?? p?.textContent ?? null;
        if (char && !chars.includes(char)) {
            chars.push(char);
        }

        el.dataset.char = char
        dialog.append(el)

        const br = document.createElement('br')
        dialog.append(br)

    }

    $('dialogChar').replaceChildren()
    for (let i = 0; i < chars.length; i++) {
        const btn = document.createElement('button')
        btn.textContent = chars[i]

        btn.addEventListener('click', () => {
            selectedChar(btn.textContent)

            document.querySelectorAll('#dialogChar button').forEach(b => {
                b.style.borderLeft = '2px solid #a9afb4';
            });
            btn.style.borderLeft = '4px solid #a9afb4'
        })

        $('dialogChar').append(btn)
    }
}

//setting
function renderSetting() {
    const text = editor.getHTML()
    const parser = new DOMParser()
    const setting = $('settingContents')
    const doc = parser.parseFromString(text, 'text/html')

    doc.querySelectorAll('blockquote').forEach((quote) => quote.remove())
    setting.replaceChildren(...Array.from(doc.body.childNodes))
}


//print
$('print').addEventListener('click', async () => {
    const hash = hashRender()

    const content = hash === 'dialog'
    ? $('dialogContents').innerText
    : hash === 'setting'
        ? $('settingContents').innerText
        : editor.getMarkdown()

    const file = new File([content], `${project.name}.md`, { 
        type: 'text/markdown;charset=utf-8' 
    })

    if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
            await navigator.share({
                files: [file],
                title: file.name
            })
            return
        } catch (error) {
            if (error.name === 'AbortError') return
            if (error.name !== 'NotAllowedError') throw error
        }
    }

    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name
    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000)
})

$('share').addEventListener('click', async () => {await navigator.clipboard.writeText(window.location.href);})

renderDialog()
renderSetting()
hashRender()