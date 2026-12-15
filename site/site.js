// 내려받기 링크를 GitHub 최신 릴리즈 파일로 바꾸고, 방문자의 운영체제를 표시한다.
// 릴리즈 파일 이름에 버전이 들어가므로(예: RHWP.STUDIO-1.0.6-arm64.dmg) 이름 대신 패턴으로 찾는다.
// API를 못 쓰면 HTML에 적힌 릴리즈 페이지 링크가 그대로 남는다.
(() => {
  const REPO = 'dungjiworks/rhwpstudio';

  const MATCHERS = {
    'mac-arm64': (name) => /arm64\.dmg$/i.test(name),
    'mac-x64': (name) => /\.dmg$/i.test(name) && !/arm64/i.test(name),
    'win-setup': (name) => /setup.*\.exe$/i.test(name),
    'win-portable': (name) => /\.exe$/i.test(name) && !/setup/i.test(name),
  };

  const status = document.querySelector('[data-release-status]');

  markThisDevice();
  setupCopyButtons();
  loadLatestRelease();

  async function loadLatestRelease() {
    try {
      const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      applyRelease(await res.json());
    } catch {
      status.textContent = '버튼을 누르면 GitHub 릴리즈 페이지로 이동합니다.';
    }
  }

  function applyRelease(release) {
    let missing = 0;
    document.querySelectorAll('[data-asset]').forEach((link) => {
      const match = MATCHERS[link.dataset.asset];
      const asset = release.assets.find((a) => match(a.name));
      const meta = link.querySelector('[data-asset-meta]');
      if (!asset) {
        missing += 1;
        meta.textContent = '릴리즈 페이지에서 받기';
        return;
      }
      link.href = asset.browser_download_url;
      meta.textContent = `${extension(asset.name)}, ${formatSize(asset.size)}`;
    });

    const date = new Date(release.published_at).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    status.textContent = `최신 버전 ${release.tag_name}, ${date}`;
    if (missing) status.textContent += ' (일부 파일은 릴리즈 페이지에서 받으세요)';
  }

  function extension(name) {
    const dot = name.lastIndexOf('.');
    return dot === -1 ? '' : name.slice(dot);
  }

  function formatSize(bytes) {
    return `${Math.round(bytes / (1024 * 1024))}MB`;
  }

  function detectOS() {
    const ua = navigator.userAgent;
    const platform = navigator.userAgentData?.platform || navigator.platform || '';
    const touchMac = /Mac/i.test(platform) && navigator.maxTouchPoints > 1; // iPadOS는 Mac처럼 보인다
    if (/Android|iPhone|iPad|iPod/i.test(ua) || touchMac) return 'mobile';
    if (/Mac/i.test(platform)) return 'mac';
    if (/Win/i.test(platform)) return 'win';
    return null;
  }

  function markThisDevice() {
    const os = detectOS();
    if (os === 'mobile') {
      document.querySelector('[data-mobile-note]').hidden = false;
      return;
    }
    const group = os && document.querySelector(`[data-os="${os}"]`);
    if (!group) return;
    group.querySelector('.this-device').hidden = false;

    if (os === 'win') {
      group.querySelector('[data-asset="win-setup"]').classList.add('is-match');
      return;
    }
    // Chrome, Edge는 CPU 종류를 알려 준다. Safari, Firefox에서는 Mac 묶음만 표시한다.
    navigator.userAgentData
      ?.getHighEntropyValues(['architecture'])
      .then(({ architecture }) => {
        const key = architecture === 'arm' ? 'mac-arm64' : architecture === 'x86' ? 'mac-x64' : null;
        if (key) group.querySelector(`[data-asset="${key}"]`).classList.add('is-match');
      })
      .catch(() => {});
  }

  function setupCopyButtons() {
    document.querySelectorAll('[data-copy]').forEach((button) => {
      const label = button.textContent;
      button.addEventListener('click', async () => {
        const text = document.getElementById(button.dataset.copy).textContent;
        try {
          await navigator.clipboard.writeText(text);
          button.textContent = '복사했습니다';
        } catch {
          button.textContent = '직접 선택해 복사하세요';
        }
        setTimeout(() => {
          button.textContent = label;
        }, 2000);
      });
    });
  }
})();
