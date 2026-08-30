/**
 * Server-side GitHub file & recursive repository explorer service.
 * Discovers ALL source files and image assets across the entire repository (including subfolders like public/, src/assets/, docs/, etc.)
 * Also parses README / Markdown files to extract embedded screenshots (user-attachments) and embedded code snippets!
 */

const PREFERRED_ENTRY_FILES = [
  'main.py', 'app.py', 'server.py', 'index.js', 'app.js', 'server.js',
  'App.jsx', 'App.tsx', 'index.ts', 'main.go', 'main.rs', 'Main.java',
  'main.cpp', 'main.c', 'script.js', 'index.html', 'README.md', 'readme.md'
];

const CODE_EXT_REGEX = /\.(py|js|ts|jsx|tsx|java|cpp|c|h|hpp|cs|go|rs|rb|php|swift|kt|scala|r|sql|sh|bash|dart|lua|json|yaml|yml|html|css|md|xml)$/i;
const IMAGE_EXT_REGEX = /\.(png|jpg|jpeg|gif|svg|webp|ico|bmp|tiff?)$/i;

function categorizeFileType(filename) {
  if (IMAGE_EXT_REGEX.test(filename)) return 'image';
  if (CODE_EXT_REGEX.test(filename)) return 'code';
  return 'other';
}

/**
 * Extract embedded screenshots and code snippets from Markdown/README content.
 */
function extractMarkdownAssets(markdownContent) {
  const embeddedImages = [];
  const embeddedCodeFiles = [];

  if (!markdownContent || typeof markdownContent !== 'string') {
    return { embeddedImages, embeddedCodeFiles };
  }

  const seenImageUrls = new Set();

  // 1. Extract markdown image syntax ![alt](url)
  const mdImgRegex = /!\[([^\]]*)\]\((https?:\/\/[^\s\)]+)\)/g;
  let match;
  while ((match = mdImgRegex.exec(markdownContent)) !== null) {
    const alt = match[1] || 'Embedded Screenshot';
    const imgUrl = match[2];
    if (!seenImageUrls.has(imgUrl)) {
      seenImageUrls.add(imgUrl);
      embeddedImages.push({
        name: alt || 'Embedded Screenshot',
        path: `README / ${alt || 'Screenshot'}`,
        size: 0,
        downloadUrl: imgUrl,
        category: 'image',
      });
    }
  }

  // 2. Extract HTML img tags <img src="url">
  const htmlImgRegex = /<img[^>]+src=["'](https?:\/\/[^"']+)["']/gi;
  while ((match = htmlImgRegex.exec(markdownContent)) !== null) {
    const imgUrl = match[1];
    if (!seenImageUrls.has(imgUrl)) {
      seenImageUrls.add(imgUrl);
      embeddedImages.push({
        name: 'Embedded Image',
        path: `README / Embedded Image`,
        size: 0,
        downloadUrl: imgUrl,
        category: 'image',
      });
    }
  }

  // 3. Extract GitHub user-attachments & asset links
  const userAssetRegex = /(https:\/\/github\.com\/user-attachments\/assets\/[a-f0-9-]+|https:\/\/user-images\.githubusercontent\.com\/[^\s\)]+)/gi;
  while ((match = userAssetRegex.exec(markdownContent)) !== null) {
    const imgUrl = match[1];
    if (!seenImageUrls.has(imgUrl)) {
      seenImageUrls.add(imgUrl);
      embeddedImages.push({
        name: 'GitHub Attachment Asset',
        path: `README / Screenshot Asset`,
        size: 0,
        downloadUrl: imgUrl,
        category: 'image',
      });
    }
  }

  // 4. Extract embedded code blocks with headers (e.g. ### MainActivity.java followed by ```java ...)
  const codeBlockRegex = /(?:###?\s*([a-zA-Z0-9_\-\.]+\.[a-zA-Z0-9]+)[\s\S]*?)?```([a-zA-Z0-9_\-\+]*)\n([\s\S]*?)```/g;
  let codeMatch;
  let codeIndex = 1;

  while ((codeMatch = codeBlockRegex.exec(markdownContent)) !== null) {
    const fileNameHeader = codeMatch[1];
    const langTag = codeMatch[2] || 'code';
    const codeSnippet = codeMatch[3];

    if (codeSnippet && codeSnippet.trim().length > 10) {
      const ext = langTag === 'java' ? 'java' : langTag === 'xml' ? 'xml' : langTag === 'python' ? 'py' : langTag === 'javascript' || langTag === 'js' ? 'js' : langTag === 'cpp' ? 'cpp' : 'txt';
      const fileName = fileNameHeader || `Embedded_Snippet_${codeIndex}.${ext}`;

      embeddedCodeFiles.push({
        name: fileName,
        path: `README.md -> ${fileName}`,
        size: codeSnippet.length,
        downloadUrl: null,
        inlineContent: codeSnippet.trim(),
        category: 'code',
      });
      codeIndex++;
    }
  }

  return { embeddedImages, embeddedCodeFiles };
}

async function fetchGitHubFileServer(url) {
  if (!url || typeof url !== 'string') {
    const err = new Error('A valid GitHub URL is required.');
    err.statusCode = 400;
    throw err;
  }

  let cleanUrl = url.trim();

  // Standardize protocol
  if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
    cleanUrl = `https://${cleanUrl}`;
  }

  // Ensure it's a GitHub URL
  if (!cleanUrl.includes('github.com') && !cleanUrl.includes('raw.githubusercontent.com')) {
    const err = new Error('URL must be a valid public GitHub link (github.com or raw.githubusercontent.com).');
    err.statusCode = 400;
    throw err;
  }

  const headers = {
    'User-Agent': 'AICodeReviewer-App/2.0',
    'Accept': 'application/vnd.github.v3+json, text/plain, */*',
  };

  // Case A: Repository homepage or folder URL (e.g. https://github.com/user/repo)
  if (cleanUrl.includes('github.com') && !cleanUrl.includes('/blob/') && !cleanUrl.includes('raw.githubusercontent.com')) {
    const pathParts = cleanUrl.replace(/^https?:\/\/github\.com\//, '').split('#')[0].split('?')[0].split('/').filter(Boolean);

    if (pathParts.length >= 2) {
      const owner = pathParts[0];
      const repo = pathParts[1];

      try {
        // 1. Fetch repo details for default branch
        const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
        let defaultBranch = 'main';
        if (repoRes.ok) {
          const repoData = await repoRes.json();
          if (repoData.default_branch) defaultBranch = repoData.default_branch;
        }

        // 2. Fetch recursive git tree to discover files in all subfolders
        const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`, { headers });

        let rawTreeItems = [];
        if (treeRes.ok) {
          const treeData = await treeRes.json();
          if (Array.isArray(treeData.tree)) {
            rawTreeItems = treeData.tree.filter((item) => item.type === 'blob');
          }
        }

        // Fallback to /contents if git tree is empty
        if (rawTreeItems.length === 0) {
          const contentsRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents`, { headers });
          if (contentsRes.ok) {
            const contents = await contentsRes.json();
            if (Array.isArray(contents)) {
              rawTreeItems = contents.filter((item) => item.type === 'file');
            }
          }
        }

        if (rawTreeItems.length > 0) {
          const codeFiles = [];
          const imageFiles = [];
          const otherFiles = [];

          for (const item of rawTreeItems) {
            const filename = item.path.split('/').pop() || item.path;
            const category = categorizeFileType(filename);
            const downloadUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${defaultBranch}/${item.path}`;

            const fileObj = {
              name: filename,
              path: item.path,
              size: item.size || 0,
              downloadUrl,
              category,
            };

            if (category === 'code') codeFiles.push(fileObj);
            else if (category === 'image') imageFiles.push(fileObj);
            else otherFiles.push(fileObj);
          }

          // Pick best default entry file for code preview
          let selectedFile = null;
          for (const prefName of PREFERRED_ENTRY_FILES) {
            const match = codeFiles.find((f) => f.name.toLowerCase() === prefName.toLowerCase());
            if (match) {
              selectedFile = match;
              break;
            }
          }

          if (!selectedFile && codeFiles.length > 0) {
            selectedFile = codeFiles[0];
          }

          let initialCode = '';
          let activePath = selectedFile ? selectedFile.path : '';

          if (selectedFile && selectedFile.downloadUrl) {
            const fileRes = await fetch(selectedFile.downloadUrl, { headers });
            if (fileRes.ok) {
              initialCode = await fileRes.text();
            }
          }

          // Extract embedded images and code snippets from Markdown/README files
          if (initialCode && (activePath.toLowerCase().endsWith('.md') || activePath.toLowerCase().includes('readme'))) {
            const { embeddedImages, embeddedCodeFiles } = extractMarkdownAssets(initialCode);

            // Add embedded image attachments to imageFiles array!
            for (const embImg of embeddedImages) {
              if (!imageFiles.some((i) => i.downloadUrl === embImg.downloadUrl)) {
                imageFiles.push(embImg);
              }
            }

            // Add embedded code snippets to codeFiles array!
            for (const embCode of embeddedCodeFiles) {
              if (!codeFiles.some((c) => c.name === embCode.name)) {
                codeFiles.push(embCode);
              }
            }

            // If the default selected file was README.md, but embedded code blocks exist (e.g. MainActivity.java), select the first embedded code block!
            if (embeddedCodeFiles.length > 0) {
              initialCode = embeddedCodeFiles[0].inlineContent;
              activePath = embeddedCodeFiles[0].path;
            }
          }

          return {
            isRepoExplorer: true,
            repoName: `${owner}/${repo}`,
            codeFiles,
            imageFiles,
            otherFiles,
            code: initialCode,
            activeFilePath: activePath,
          };
        }
      } catch (apiErr) {
        console.warn('[GitHub Recursive Tree Discover Warning]', apiErr.message);
      }
    }
  }

  // Case B: Direct file URL
  let targetUrl = cleanUrl;
  if (targetUrl.includes('github.com') && targetUrl.includes('/blob/')) {
    targetUrl = targetUrl
      .replace('github.com', 'raw.githubusercontent.com')
      .replace('/blob/', '/');
  }

  try {
    const response = await fetch(targetUrl, { headers });

    if (response.status === 404) {
      const err = new Error('File not found on GitHub. Please check the URL or verify that the repository is public.');
      err.statusCode = 404;
      throw err;
    }

    if (!response.ok) {
      const err = new Error(`GitHub server returned status code ${response.status}.`);
      err.statusCode = response.status >= 400 && response.status < 600 ? response.status : 502;
      throw err;
    }

    const content = await response.text();

    if (!content || !content.trim()) {
      const err = new Error('The requested GitHub file is empty.');
      err.statusCode = 400;
      throw err;
    }

    const filename = cleanUrl.split('/').pop() || 'file';

    const { embeddedImages, embeddedCodeFiles } = extractMarkdownAssets(content);

    return {
      isRepoExplorer: true,
      repoName: 'GitHub Import',
      codeFiles: [
        { name: filename, path: filename, downloadUrl: targetUrl, category: categorizeFileType(filename) },
        ...embeddedCodeFiles,
      ],
      imageFiles: embeddedImages,
      otherFiles: [],
      code: embeddedCodeFiles.length > 0 ? embeddedCodeFiles[0].inlineContent : content,
      activeFilePath: filename,
    };
  } catch (error) {
    if (error.statusCode) throw error;
    console.error('[GitHub Service Error]', error.message);
    const err = new Error(`Failed to fetch file from GitHub: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }
}

/**
 * Proxy raw GitHub image buffer server-side to guarantee clean image rendering in browser <img> tags.
 */
async function proxyGitHubImage(assetUrl, res) {
  if (!assetUrl || !assetUrl.startsWith('http')) {
    res.status(400).send('Invalid asset URL');
    return;
  }

  try {
    const headers = { 'User-Agent': 'AICodeReviewer-App/2.0' };
    const fetchRes = await fetch(assetUrl, { headers });

    if (!fetchRes.ok) {
      res.status(fetchRes.status).send('Failed to load image asset from GitHub');
      return;
    }

    const contentType = fetchRes.headers.get('content-type') || 'image/png';
    const buffer = await fetchRes.arrayBuffer();

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(Buffer.from(buffer));
  } catch (err) {
    console.error('[Image Proxy Error]', err.message);
    res.status(500).send('Error proxying image asset');
  }
}

module.exports = { fetchGitHubFileServer, proxyGitHubImage };
