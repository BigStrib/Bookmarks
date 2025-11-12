const fetch = require('node-fetch');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
  const GITHUB_REPO = process.env.GITHUB_REPO;

  if (!GITHUB_TOKEN || !GITHUB_REPO) {
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: 'Server not configured. Check environment variables in Netlify.' 
      })
    };
  }

  try {
    const { action, data } = JSON.parse(event.body);

    const fileResponse = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/contents/bookmarks.json`,
      {
        headers: {
          'Authorization': `token ${GITHUB_TOKEN}`,
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'Netlify-Function'
        }
      }
    );

    if (!fileResponse.ok) {
      throw new Error(`GitHub API error: ${fileResponse.statusText}`);
    }

    const fileData = await fileResponse.json();
    const currentContent = JSON.parse(
      Buffer.from(fileData.content, 'base64').toString('utf-8')
    );

    let newContent;
    let commitMessage;

    if (action === 'add-bookmark') {
      const { folderId, bookmark } = data;
      const folder = currentContent.folders.find(f => f.id === folderId);
      
      if (!folder) {
        return {
          statusCode: 400,
          body: JSON.stringify({ error: 'Folder not found' })
        };
      }

      folder.bookmarks.push(bookmark);
      newContent = currentContent;
      commitMessage = `Add bookmark: ${bookmark.name}`;

    } else if (action === 'add-folder') {
      const { folder } = data;
      currentContent.folders.push(folder);
      newContent = currentContent;
      commitMessage = `Add folder: ${folder.name}`;

    } else if (action === 'delete-bookmark') {
      const { folderId, bookmarkIndex } = data;
      const folder = currentContent.folders.find(f => f.id === folderId);
      
      if (!folder) {
        return {
          statusCode: 400,
          body: JSON.stringify({ error: 'Folder not found' })
        };
      }

      const deletedBookmark = folder.bookmarks.splice(bookmarkIndex, 1)[0];
      newContent = currentContent;
      commitMessage = `Delete bookmark: ${deletedBookmark.name}`;

    } else {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Invalid action' })
      };
    }

    const updateResponse = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/contents/bookmarks.json`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `token ${GITHUB_TOKEN}`,
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json',
          'User-Agent': 'Netlify-Function'
        },
        body: JSON.stringify({
          message: commitMessage,
          content: Buffer.from(
            JSON.stringify(newContent, null, 2)
          ).toString('base64'),
          sha: fileData.sha
        })
      }
    );

    if (!updateResponse.ok) {
      const errorData = await updateResponse.json();
      throw new Error(`Failed to update GitHub: ${errorData.message}`);
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        success: true, 
        message: 'Bookmarks updated successfully',
        data: newContent
      })
    };

  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: error.message || 'Internal server error' 
      })
    };
  }
};