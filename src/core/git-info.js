// Source file from the docmd project — https://github.com/mgks/docmd

const { execSync } = require('child_process');
const path = require('path');

/**
 * Get git metadata for a file
 * @param {string} filePath - Absolute path to the file
 * @param {object} config - Git integration configuration
 * @returns {object} Git metadata (lastUpdated, contributors, editUrl)
 */
function getGitInfo(filePath, config) {
  // Return null if git integration is disabled
  if (!config.gitIntegration || !config.gitIntegration.enabled) {
    return null;
  }

  const gitConfig = config.gitIntegration;
  const result = {
    lastUpdated: null,
    contributors: [],
    editUrl: null,
  };

  try {
    // Check if we're in a git repository
    execSync('git rev-parse --git-dir', { stdio: 'ignore' });
  } catch (e) {
    // Not a git repository, return null
    return null;
  }

  // Get relative path from repository root
  const repoRoot = execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim();
  const relativePath = path.relative(repoRoot, filePath);

  // Get last updated date
  if (gitConfig.lastUpdated) {
    try {
      const lastCommitDate = execSync(
        `git log -1 --format=%ai "${filePath}"`,
        { encoding: 'utf8' }
      ).trim();
      
      if (lastCommitDate) {
        result.lastUpdated = new Date(lastCommitDate);
      }
    } catch (e) {
      console.warn(`Could not get last updated date for ${relativePath}`);
    }
  }

  // Get contributors
  if (gitConfig.contributors) {
    try {
      const contributors = execSync(
        `git log --format='%aN <%aE>' "${filePath}" | sort | uniq`,
        { encoding: 'utf8' }
      ).trim();
      
      if (contributors) {
        result.contributors = contributors.split('\n').map(line => {
          const match = line.match(/^(.+?)\s*<(.+?)>$/);
          if (match) {
            return { name: match[1], email: match[2] };
          }
          return { name: line, email: null };
        });
      }
    } catch (e) {
      console.warn(`Could not get contributors for ${relativePath}`);
    }
  }

  // Generate edit URL
  if (gitConfig.editUrl && gitConfig.repository) {
    const docsPath = gitConfig.docsPath || 'docs';
    const branch = gitConfig.branch || 'main';
    
    // Calculate relative path from docs directory
    const srcDir = path.resolve(process.cwd(), config.srcDir || 'docs');
    const relativeFromDocs = path.relative(srcDir, filePath);
    
    // Construct GitHub edit URL
    const repoUrl = gitConfig.repository.replace(/\.git$/, '');
    result.editUrl = `${repoUrl}/edit/${branch}/${docsPath}/${relativeFromDocs}`;
  }

  return result;
}

/**
 * Format date for display
 * @param {Date} date - Date object
 * @returns {string} Formatted date string
 */
function formatDate(date) {
  if (!date) return null;
  
  const options = { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  };
  
  return date.toLocaleDateString('en-US', options);
}

module.exports = {
  getGitInfo,
  formatDate,
};

