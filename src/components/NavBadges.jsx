import React from 'react';
import { useGitHubStars, GITHUB_REPO, compact } from '../nav-stats.js';

/**
 * Top-right of the hero, opposite the logo: a GitHub "Star" button with the
 * repo's star count. Hidden when there's no repo link.
 */
export default function NavBadges({ children }) {
  const stars = useGitHubStars();
  if (!GITHUB_REPO && !children) return null;

  return (
    <nav className="hero-nav" aria-label="Site">
      {children}
      {GITHUB_REPO && (
        <a
          className="star-btn"
          href={GITHUB_REPO.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={stars === null ? 'Star Claudie on GitHub' : `Star Claudie on GitHub, ${stars.toLocaleString('en-US')} stars`}
        >
          <svg className="star-gh" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path
              fill="currentColor"
              d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
            />
          </svg>
          <span className="star-label">Star</span>
          <svg className="star-icon" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 1.2l2.03 4.12 4.55.66-3.29 3.2.78 4.53L8 11.57l-4.07 2.14.78-4.53-3.29-3.2 4.55-.66z" fill="currentColor" />
          </svg>
          {stars !== null && <span className="star-count">{compact(stars)}</span>}
        </a>
      )}
    </nav>
  );
}
