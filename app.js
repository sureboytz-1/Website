/* Simple frontend-only app logic using localStorage.
   - AppAuth for register/login/session
   - Dashboard for rendering pages & admin CRUD
*/

window.AppAuth = (function(){
  const LS = 'sureboy_users_v1';
  const SESS = 'sureboy_session_v1';

  // Seed admin if not present
  function seedAdmin(){
    const users = JSON.parse(localStorage.getItem(LS) || '[]');
    if(!users.find(u=>u.email === 'salminsureboytz@gmail.com')){
      users.push({
        id: 'admin-1',
        name: 'Sureboy Admin',
        email: 'salminsureboytz@gmail.com',
        username: 'sureboy',
        pass: 'Admin@1234!',
        role: 'admin'
      });
      localStorage.setItem(LS, JSON.stringify(users));
    }
  }

  seedAdmin();

  function getUsers(){ return JSON.parse(localStorage.getItem(LS) || '[]'); }
  function saveUsers(u){ localStorage.setItem(LS, JSON.stringify(u)); }

  function register({name,email,username,pass}){
    const users = getUsers();
    if(users.find(x=>x.email===email || x.username===username)) return {success:false, msg:'Email/Username tayari imetumika.'};
    const id = 'u-'+Date.now();
    users.push({id,name,email,username,pass,role:'user'});
    saveUsers(users);
    return {success:true};
  }

  function login(id, pass){
    const users = getUsers();
    const user = users.find(u => (u.email === id || u.username === id));
    if(!user) return {success:false, msg:'User haipo.'};
    if(user.pass !== pass) return {success:false, msg:'Password si sahihi.'};
    localStorage.setItem(SESS, JSON.stringify({id:user.id, ts:Date.now()}));
    return {success:true, user};
  }

  function currentUser(){
    const s = JSON.parse(localStorage.getItem(SESS) || 'null');
    if(!s) return null;
    const u = getUsers().find(x=>x.id === s.id);
    return u || null;
  }

  function logout(){ localStorage.removeItem(SESS); }

  function ensureSession(){
    const u = currentUser();
    if(!u){
      // Not logged in: redirect to login
      if(!/login\.html|register\.html|index\.html/.test(location.pathname)) {
        location.href = 'login.html';
      }
    } else {
      // OK
    }
  }

  return {register, login, currentUser, logout, ensureSession};
})();

window.Dashboard = (function(){
  const LS_POSTS = 'sureboy_posts_v1';
  function getPosts(){ return JSON.parse(localStorage.getItem(LS_POSTS) || '[]'); }
  function savePosts(p){ localStorage.setItem(LS_POSTS, JSON.stringify(p)); }

  // sample seed post
  if(!localStorage.getItem(LS_POSTS)){
    savePosts([{
      id:'p-'+Date.now(),
      title:'Welcome to Sureboy Tech',
      summary:'First post on the portal',
      content:'This portal is built as a technology hub prototype.',
      img:'',
      author:'System',
      created:Date.now()
    }]);
  }

  function init(){
    // Wire menu
    const menu = document.querySelectorAll('.side-menu a');
    menu.forEach(m => m.addEventListener('click', ()=>{
      menu.forEach(x=>x.classList.remove('active'));
      m.classList.add('active');
      const page = m.getAttribute('data-page');
      showPage(page);
    }));
    document.getElementById('logoutBtn').addEventListener('click', ()=>{
      AppAuth.logout();
      location.href = 'login.html';
    });

    const user = AppAuth.currentUser();
    if(user){
      document.getElementById('userName').textContent = user.name || user.username;
      document.getElementById('userEmail').textContent = user.email;
      // hide admin link for non-admins
      if(user.role !== 'admin'){ document.getElementById('adminLink').style.display = 'none'; }
    }

    showPage('home');
  }

  function showPage(page){
    const title = document.getElementById('pageTitle');
    const content = document.getElementById('pageContent');
    const actions = document.getElementById('mainActions');
    actions.innerHTML='';
    title.textContent = page === 'home' ? 'Home' : (page.charAt(0).toUpperCase()+page.slice(1));
    if(page === 'home'){
      renderHome(content);
    } else if(page === 'updates'){
      renderUpdates(content, actions);
    } else if(page === 'projects'){
      renderProjects(content, actions);
    } else if(page === 'contact'){
      renderContact(content);
    } else if(page === 'social'){
      renderSocial(content);
    } else if(page === 'admin'){
      renderAdmin(content, actions);
    }
  }

  function renderHome(container){
    container.innerHTML = `
      <h3>Welcome ${AppAuth.currentUser()?AppAuth.currentUser().name:'Guest'}</h3>
      <p class="muted">Browse Tech Updates and Projects. Only admin can add or edit content.</p>
      <div class="card">
        <h4>Latest Posts</h4>
        <div id="homePosts"></div>
      </div>
    `;
    const hp = document.getElementById('homePosts');
    const posts = getPosts().slice().reverse().slice(0,3);
    hp.innerHTML = posts.map(p => `<div class="post-card"><h4>${p.title}</h4><p class="muted">${p.summary}</p></div>`).join('');
  }

  function renderUpdates(container, actions){
    container.innerHTML = `<h3>Tech Updates</h3><div id="postsGrid" class="posts-grid"></div>`;
    // if admin, show Add button
    const user = AppAuth.currentUser();
    if(user && user.role === 'admin'){
      const btn = document.createElement('button'); btn.className='btn'; btn.textContent='Add Post';
      btn.onclick = ()=>openModal();
      actions.appendChild(btn);
    }
    refreshPostsGrid();
  }

  function refreshPostsGrid(){
    const grid = document.getElementById('postsGrid');
    if(!grid) return;
    const posts = getPosts().slice().reverse();
    grid.innerHTML = posts.map(p => `
      <div class="post-card">
        ${p.img?`<img src="${p.img}" alt="">`:''}
        <h4>${p.title}</h4>
        <p class="muted">${p.summary}</p>
        <div class="post-actions">
          <button class="btn outline" onclick="Dashboard.viewPost('${p.id}')">View</button>
          ${AppAuth.currentUser() && AppAuth.currentUser().role==='admin' ? `<button class="btn" onclick="Dashboard.editPost('${p.id}')">Edit</button> <button class="btn outline" onclick="Dashboard.deletePost('${p.id}')">Delete</button>` : ''}
        </div>
      </div>
    `).join('');
  }

  function viewPost(id){
    const p = getPosts().find(x=>x.id===id);
    const container = document.getElementById('pageContent');
    container.innerHTML = `<h3>${p.title}</h3><p class="muted">${p.summary}</p>${p.img?`<img src="${p.img}" style="max-width:300px;border-radius:8px">`:''}<div style="margin-top:12px">${p.content}</div>`;
  }

  function renderProjects(container, actions){
    container.innerHTML = `<h3>Projects Gallery</h3><div id="projectsGrid" class="posts-grid"></div>`;
    refreshProjects();
    const user = AppAuth.currentUser();
    if(user && user.role==='admin'){
      const btn = document.createElement('button'); btn.className='btn'; btn.textContent='Add Project';
      // reuse modal for posts
      btn.onclick = ()=>openModal();
      actions.appendChild(btn);
    }
  }

  function refreshProjects(){
    const grid = document.getElementById('projectsGrid');
    if(!grid) return;
    const posts = getPosts().slice().reverse();
    grid.innerHTML = posts.map(p => `
      <div class="post-card">
        ${p.img?`<img src="${p.img}" alt="">`:''}
        <h4>${p.title}</h4>
        <p class="muted">${p.summary}</p>
      </div>
    `).join('');
  }

  function renderContact(container){
    container.innerHTML = `
      <h3>Contact</h3>
      <p>Email: <a href="mailto:salminsureboy@gmail.com">salminsureboy@gmail.com</a></p>
      <p>Phones: <a href="tel:+255767546334">0767546334</a>, <a href="tel:+255680718333">0680718333</a></p>
      <h4>Send Message</h4>
      <form id="contactForm">
        <input id="cname" placeholder="Jina" required>
        <input id="cemail" placeholder="Email" required>
        <textarea id="cmsg" placeholder="Ujumbe" required></textarea>
        <button class="btn">Tuma (opens mail)</button>
      </form>
    `;
    document.getElementById('contactForm').addEventListener('submit', function(e){
      e.preventDefault();
      const name = document.getElementById('cname').value;
      const email = document.getElementById('cemail').value;
      const msg = document.getElementById('cmsg').value;
      const mailto = `mailto:salminsureboy@gmail.com?subject=Message from ${encodeURIComponent(name)}&body=${encodeURIComponent(msg + '\n\nFrom: ' + name + ' <' + email + '>')}`;
      window.location.href = mailto;
    });
  }

  function renderSocial(container){
    container.innerHTML = `<h3>Social Media</h3>
      <p><a href="https://www.facebook.com/profile.php?id=61574575664332&mibextid=ZbWKwL" target="_blank">Facebook</a></p>
      <p><a href="https://tiktok.com/@salminsureboy" target="_blank">TikTok</a></p>
      <p><a href="https://wa.me/255680718333" target="_blank">WhatsApp</a></p>
      <p><a href="https://www.instagram.com/sureboytz_b20?igsh=aDNoa2d2azdlZG1n" target="_blank">Instagram</a></p>
      <p><a href="mailto:salminsureboytz@gmail.com">Gmail</a></p>
    `;
  }

  // Admin page
  function renderAdmin(container, actions){
    const user = AppAuth.currentUser();
    if(!user || user.role !== 'admin'){ container.innerHTML = '<p class="muted">You do not have permission to view admin panel.</p>'; return; }
    container.innerHTML = `
      <h3>Admin Panel</h3>
      <div>
        <button id="addP" class="btn">Add Post</button>
        <button id="viewUsers" class="btn outline">View Registered Users</button>
        <button id="uploadBtn" class="btn outline">Upload File (store name)</button>
      </div>
      <div id="adminArea" style="margin-top:12px"></div>
    `;
    document.getElementById('addP').addEventListener('click', ()=>openModal());
    document.getElementById('viewUsers').addEventListener('click', ()=>showUsers());
    document.getElementById('uploadBtn').addEventListener('click', ()=>uploadFile());
  }

  function showUsers(){
    const users = JSON.parse(localStorage.getItem('sureboy_users_v1')||'[]');
    const area = document.getElementById('adminArea');
    area.innerHTML = '<h4>Registered Users</h4><ul>'+users.map(u=>`<li>${u.name} — ${u.email} (${u.role||'user'})</li>`).join('') + '</ul>';
  }

  function uploadFile(){
    const name = prompt('Enter filename to store (simulation):');
    if(!name) return;
    const list = JSON.parse(localStorage.getItem('sureboy_files_v1')||'[]');
    list.push({name, uploadedBy:AppAuth.currentUser().email, ts:Date.now()});
    localStorage.setItem('sureboy_files_v1', JSON.stringify(list));
    alert('File name stored. (This is simulation in frontend-only prototype.)');
  }

  // Modal handling
  function openModal(editId){
    const modal = document.getElementById('modal');
    modal.classList.remove('hidden');
    document.getElementById('modalTitle').textContent = editId ? 'Edit Post' : 'Add Post';
    if(editId){
      const p = getPosts().find(x=>x.id===editId);
      document.getElementById('postTitle').value = p.title;
      document.getElementById('postSummary').value = p.summary;
      document.getElementById('postContent').value = p.content;
      document.getElementById('postImage').value = p.img || '';
      modal.dataset.editId = editId;
    } else {
      document.getElementById('postTitle').value = '';
      document.getElementById('postSummary').value = '';
      document.getElementById('postContent').value = '';
      document.getElementById('postImage').value = '';
      modal.dataset.editId = '';
    }
    document.getElementById('closeModal').onclick = ()=>closeModal();
    document.getElementById('savePost').onclick = savePost;
  }

  function closeModal(){
    const modal = document.getElementById('modal');
    modal.classList.add('hidden');
    delete modal.dataset.editId;
  }

  function savePost(){
    const title = document.getElementById('postTitle').value.trim();
    const summary = document.getElementById('postSummary').value.trim();
    const content = document.getElementById('postContent').value.trim();
    const img = document.getElementById('postImage').value.trim();
    if(!title){ alert('Title required'); return; }
    const posts = getPosts();
    const modal = document.getElementById('modal');
    const editId = modal.dataset.editId;
    if(editId){
      const idx = posts.findIndex(x=>x.id===editId);
      posts[idx] = {...posts[idx], title, summary, content, img};
    } else {
      posts.push({id:'p-'+Date.now(), title, summary, content, img, author:AppAuth.currentUser().email, created:Date.now()});
    }
    savePosts(posts);
    closeModal();
    refreshPostsGrid();
    refreshProjects();
    alert('Post saved.');
  }

  function editPost(id){ openModal(id); }
  function deletePost(id){
    if(!confirm('Delete post?')) return;
    const posts = getPosts().filter(x=>x.id!==id);
    savePosts(posts);
    refreshPostsGrid();
    refreshProjects();
  }

  return {init, viewPost, editPost, deletePost};
})();