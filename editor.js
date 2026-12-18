import { logOut } from './auth.js'
import { supabase } from './client.js'

const fullHash = window.location.hash; 
const id = window.location.hash.slice(1); 

const h1 = document.querySelector('h1')

async function getSupabase(id) {
    const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .single();

    if (error) {
        console.error(error)
        alert('Could not open project: ', error)
    }

    console.log(data)
    h1.textContent = data.name
}

if (id) {
    getSupabase(id)
}