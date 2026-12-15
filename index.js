const $ = (id) => document.getElementById(id)

$('add').addEventListener('click', () => ($('createProject').showModal()))
$('createProject').addEventListener("click", (event) => {
  if (event.target === $('createProject')) {
    $('createProject').close();
  }
});