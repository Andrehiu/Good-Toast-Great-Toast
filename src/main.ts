import './style.css';

const app = document.getElementById('app');
if (!app) throw new Error('#app is missing from index.html');
app.dataset.ready = 'true';
