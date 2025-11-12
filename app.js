let currentBookmarks = null;

async function loadCurrentBookmarks() {
    try {
        const response = await fetch('bookmarks.json');
        currentBookmarks = await response.json();
        populateFolderSelect();
        displayCurrentBookmarks();
    } catch (error) {
        showAlert('Error loading bookmarks: ' + error.message, 'error');
    }
}

function populateFolderSelect() {
    const select = document.getElementById('folder-select');
    select.innerHTML = '<option value="">-- Select a folder --</option>';
    
    if (currentBookmarks.folders.length === 0) {
        select.innerHTML = '<option value="">Create a folder first</option>';
        return;
    }
    
    currentBookmarks.folders.forEach(folder => {
        const option = document.createElement('option');
        option.value = folder.id;
        option.textContent = `${folder.name} (${folder.bookmarks.length})`;
        select.appendChild(option);
    });
}

function displayCurrentBookmarks() {
    const container = document.getElementById('current-bookmarks');
    container.innerHTML = '';
    
    if (currentBookmarks.folders.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-folder-open"></i>
                <p>No folders yet</p>
            </div>
        `;
        return;
    }
    
    currentBookmarks.folders.forEach((folder) => {
        const folderDiv = document.createElement('div');
        folderDiv.className = 'admin-folder';
        
        const header = document.createElement('div');
        header.className = 'admin-folder-header';
        header.innerHTML = `
            <i class="fas fa-folder"></i>
            <h3>${folder.name}</h3>
        `;
        folderDiv.appendChild(header);
        
        if (folder.bookmarks.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'empty-state';
            empty.style.padding = '12px 0';
            empty.innerHTML = '<p style="font-size: 12px; margin: 0;">No bookmarks</p>';
            folderDiv.appendChild(empty);
        } else {
            folder.bookmarks.forEach((bookmark, bookmarkIndex) => {
                const item = document.createElement('div');
                item.className = 'admin-bookmark-item';
                
                const info = document.createElement('div');
                info.className = 'admin-bookmark-info';
                
                const name = document.createElement('div');
                name.className = 'admin-bookmark-name';
                name.textContent = bookmark.name;
                info.appendChild(name);
                
                const url = document.createElement('a');
                url.className = 'admin-bookmark-url';
                url.href = bookmark.url;
                url.target = '_blank';
                url.textContent = bookmark.url;
                info.appendChild(url);
                
                if (bookmark.description) {
                    const desc = document.createElement('div');
                    desc.className = 'admin-bookmark-desc';
                    desc.textContent = bookmark.description;
                    info.appendChild(desc);
                }
                
                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'btn btn-delete';
                deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
                deleteBtn.onclick = () => deleteBookmark(folder.id, bookmarkIndex, bookmark.name);
                
                item.appendChild(info);
                item.appendChild(deleteBtn);
                folderDiv.appendChild(item);
            });
        }
        
        container.appendChild(folderDiv);
    });
}

document.getElementById('bookmark-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';
    
    const folderId = document.getElementById('folder-select').value;
    const name = document.getElementById('bookmark-name').value;
    const url = document.getElementById('bookmark-url').value;
    const description = document.getElementById('bookmark-description').value;
    
    if (!folderId) {
        showAlert('Please select a folder', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Bookmark';
        return;
    }
    
    const bookmark = {
        name: name,
        url: url,
        description: description
    };
    
    try {
        const response = await fetch('/.netlify/functions/update-bookmarks', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'add-bookmark',
                data: {
                    folderId: folderId,
                    bookmark: bookmark
                }
            })
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Failed to add bookmark');
        }
        
        showAlert('Bookmark added successfully!', 'success');
        document.getElementById('bookmark-form').reset();
        
        currentBookmarks = result.data;
        populateFolderSelect();
        displayCurrentBookmarks();
        
    } catch (error) {
        showAlert('Error: ' + error.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Bookmark';
    }
});

document.getElementById('folder-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('folder-submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';
    
    const folderName = document.getElementById('folder-name').value;
    const folderId = folderName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    
    const folder = {
        id: folderId,
        name: folderName,
        bookmarks: []
    };
    
    try {
        const response = await fetch('/.netlify/functions/update-bookmarks', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'add-folder',
                data: {
                    folder: folder
                }
            })
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Failed to create folder');
        }
        
        showAlert('Folder created successfully!', 'success');
        document.getElementById('folder-form').reset();
        
        currentBookmarks = result.data;
        populateFolderSelect();
        displayCurrentBookmarks();
        
    } catch (error) {
        showAlert('Error: ' + error.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-plus"></i> Create Folder';
    }
});

async function deleteBookmark(folderId, bookmarkIndex, bookmarkName) {
    if (!confirm(`Delete "${bookmarkName}"?`)) {
        return;
    }
    
    try {
        showAlert('Deleting...', 'success');
        
        const response = await fetch('/.netlify/functions/update-bookmarks', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'delete-bookmark',
                data: {
                    folderId: folderId,
                    bookmarkIndex: bookmarkIndex
                }
            })
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Failed to delete bookmark');
        }
        
        showAlert('Bookmark deleted successfully!', 'success');
        
        currentBookmarks = result.data;
        populateFolderSelect();
        displayCurrentBookmarks();
        
    } catch (error) {
        showAlert('Error: ' + error.message, 'error');
    }
}

function showAlert(message, type) {
    const container = document.getElementById('alert-container');
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
    container.innerHTML = `
        <div class="alert alert-${type}">
            <i class="fas ${icon}"></i>
            <span>${message}</span>
        </div>
    `;
    
    if (type === 'success' && !message.includes('...')) {
        setTimeout(() => {
            container.innerHTML = '';
        }, 5000);
    }
}

loadCurrentBookmarks();