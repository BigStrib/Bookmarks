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
        select.innerHTML = '<option value="">No folders yet - create one below</option>';
        return;
    }
    
    currentBookmarks.folders.forEach(folder => {
        const option = document.createElement('option');
        option.value = folder.id;
        option.textContent = folder.name;
        select.appendChild(option);
    });
}

function displayCurrentBookmarks() {
    const container = document.getElementById('current-bookmarks');
    container.innerHTML = '';
    
    if (currentBookmarks.folders.length === 0) {
        container.innerHTML = '<p style="color: #666;">No folders yet. Create one below!</p>';
        return;
    }
    
    currentBookmarks.folders.forEach((folder) => {
        const folderDiv = document.createElement('div');
        folderDiv.className = 'folder';
        folderDiv.style.marginBottom = '20px';
        
        const folderHeader = document.createElement('h4');
        folderHeader.textContent = `📁 ${folder.name}`;
        folderHeader.style.color = '#000080';
        folderHeader.style.marginBottom = '8px';
        folderDiv.appendChild(folderHeader);
        
        if (folder.bookmarks.length === 0) {
            const empty = document.createElement('p');
            empty.textContent = 'No bookmarks yet';
            empty.style.marginLeft = '20px';
            empty.style.color = '#666';
            empty.style.fontSize = '14px';
            folderDiv.appendChild(empty);
        } else {
            const list = document.createElement('div');
            list.style.marginLeft = '20px';
            
            folder.bookmarks.forEach((bookmark, bookmarkIndex) => {
                const item = document.createElement('div');
                item.style.display = 'flex';
                item.style.justifyContent = 'space-between';
                item.style.padding = '8px';
                item.style.borderBottom = '1px solid #e0e0e0';
                item.style.alignItems = 'center';
                
                const info = document.createElement('div');
                info.innerHTML = `
                    <strong>${bookmark.name}</strong><br>
                    <small style="color: #0066cc;">${bookmark.url}</small>
                    ${bookmark.description ? `<br><small style="color: #666;">${bookmark.description}</small>` : ''}
                `;
                
                const deleteBtn = document.createElement('button');
                deleteBtn.textContent = '🗑️ Delete';
                deleteBtn.className = 'btn';
                deleteBtn.style.height = 'fit-content';
                deleteBtn.onclick = () => deleteBookmark(folder.id, bookmarkIndex, bookmark.name);
                
                item.appendChild(info);
                item.appendChild(deleteBtn);
                list.appendChild(item);
            });
            
            folderDiv.appendChild(list);
        }
        
        container.appendChild(folderDiv);
    });
}

document.getElementById('bookmark-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Adding...';
    
    const folderId = document.getElementById('folder-select').value;
    const name = document.getElementById('bookmark-name').value;
    const url = document.getElementById('bookmark-url').value;
    const description = document.getElementById('bookmark-description').value;
    
    if (!folderId) {
        showAlert('Please select a folder', 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Add Bookmark';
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
        
        showAlert('✓ Bookmark added successfully! It will appear on the main page in a moment.', 'success');
        document.getElementById('bookmark-form').reset();
        
        currentBookmarks = result.data;
        populateFolderSelect();
        displayCurrentBookmarks();
        
    } catch (error) {
        showAlert('Error: ' + error.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Add Bookmark';
    }
});

document.getElementById('folder-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('folder-submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating...';
    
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
        
        showAlert('✓ Folder created successfully!', 'success');
        document.getElementById('folder-form').reset();
        
        currentBookmarks = result.data;
        populateFolderSelect();
        displayCurrentBookmarks();
        
    } catch (error) {
        showAlert('Error: ' + error.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Folder';
    }
});

async function deleteBookmark(folderId, bookmarkIndex, bookmarkName) {
    if (!confirm(`Are you sure you want to delete "${bookmarkName}"?`)) {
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
        
        showAlert('✓ Bookmark deleted successfully!', 'success');
        
        currentBookmarks = result.data;
        displayCurrentBookmarks();
        
    } catch (error) {
        showAlert('Error: ' + error.message, 'error');
    }
}

function showAlert(message, type) {
    const container = document.getElementById('alert-container');
    container.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
    
    if (type === 'success' && !message.includes('...')) {
        setTimeout(() => {
            container.innerHTML = '';
        }, 5000);
    }
}

loadCurrentBookmarks();