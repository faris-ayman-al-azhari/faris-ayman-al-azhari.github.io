#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني بنود القائمة (data/menu.json) ونص صفحة «عن فارس» (data/about.json)
داخل ملفات HTML. بيتشغل تلقائيًا بعد أي تعديل من لوحة الإدارة."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

STROKE = ('<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" '
          'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>')
FILL = ('<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">%s</svg>')

ICONS = {
 'globe': '<circle cx="12" cy="12" r="9"/><path d="M3.2 12h17.6M12 3c2.6 2.7 2.6 15.3 0 18M12 3c-2.6 2.7-2.6 15.3 0 18"/>',
 'bell': '<path d="M12 4a5 5 0 0 0-5 5v4l-1.6 3h13.2L17 13V9a5 5 0 0 0-5-5Z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
 'person': '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.7-3.6 3.6-5.6 7-5.6s6.3 2 7 5.6"/>',
 'download': '<path d="M12 4v9"/><path d="M8.5 9.5 12 13l3.5-3.5"/><path d="M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15"/>',
 'share': '<path d="M12 4v10"/><path d="M8.5 7.5 12 4l3.5 3.5"/><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/>',
 'link': '<path d="M10.6 13.4a4 4 0 0 0 5.7 0l2.1-2.1a4 4 0 0 0-5.7-5.7L11.6 6.7"/><path d="M13.4 10.6a4 4 0 0 0-5.7 0l-2.1 2.1a4 4 0 0 0 5.7 5.7l1.1-1.1"/>',
 'video': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3Z"/>',
 'photo': '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m5 17 4.5-4.5L14 17l2.5-2.5L21 19"/>',
 'book': '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/>',
 'star': '<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 9.7l5.4-.8Z"/>',
 'home': '<path d="m3 11 9-7 9 7"/><path d="M5 10v9h14v-9"/>',
}

SOCIAL = {
 'facebook': ('<path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/>', 'Facebook'),
 'tiktok': ('<path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>', 'TikTok'),
 'youtube': ('<path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>', 'YouTube'),
 'instagram': ('<path d="M12 2.2c3.2 0 3.6 0 4.9.07 1.2.06 1.8.25 2.2.42.6.22 1 .5 1.4.9.4.4.7.8.9 1.4.17.4.36 1 .42 2.2.07 1.3.07 1.7.07 4.9s0 3.6-.07 4.9c-.06 1.2-.25 1.8-.42 2.2a3.9 3.9 0 0 1-.9 1.4c-.4.4-.8.7-1.4.9-.4.17-1 .36-2.2.42-1.3.07-1.7.07-4.9.07s-3.6 0-4.9-.07c-1.2-.06-1.8-.25-2.2-.42a3.9 3.9 0 0 1-1.4-.9 3.9 3.9 0 0 1-.9-1.4c-.17-.4-.36-1-.42-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.07-4.9c.06-1.2.25-1.8.42-2.2.22-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.17 1-.36 2.2-.42C8.4 2.2 8.8 2.2 12 2.2Zm0 3.4a6.4 6.4 0 1 0 0 12.8 6.4 6.4 0 0 0 0-12.8Zm0 2.2a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.4Zm6.6-2.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"/>', 'Instagram'),
 'x': ('<path d="M17.5 3h3.2l-7 8 7.8 10h-6.1l-4.8-6.3L5.1 21H1.9l7.4-8.4L1.8 3h6.2l4.4 5.8L17.5 3Zm-1.1 16h1.8L7.3 4.9H5.4L16.4 19Z"/>', 'X'),
 'telegram': ('<path d="M21.7 4.3 2.9 11.5c-1.2.5-1.2 1.2-.2 1.5l4.6 1.4 1.8 5.4c.2.6.1.8.7.8.5 0 .7-.2 1-.5l2.4-2.3 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.4c.3-1.2-.5-1.8-1.5-1.3ZM8.9 14.2l9.6-6c.5-.3.9-.1.5.2l-8 7.2-.3 3.1-1.8-4.5Z"/>', 'Telegram'),
 'whatsapp': ('<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1-.4-.1-.9-.3-1.6-.6-2.8-1.2-4.6-4-4.7-4.2-.2-.2-1.1-1.5-1.1-2.8 0-1.3.7-2 .9-2.2.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.5c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2 1.3 2.3 1.4.2.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l1.9.9c.2.1.4.2.4.3.1.2.1.6-.1 1.2Z"/>', 'WhatsApp'),
}

MENU_LABEL = {'ar': 'قائمة الموقع', 'en': 'Site menu'}
NOTE = {
 'ar': 'التنبيهات لسه مش مفعّلة على الموقع.',
 'en': "Notifications aren't live on the site yet.",
}
SOC_LABEL = {'ar': 'سوشيال', 'en': 'Social'}
LANG_TARGET = {'ar': ('/en/', 'en', 'English'), 'en': ('/', 'ar', 'عربي')}


def load(name):
    with open(os.path.join(ROOT, 'data', name), encoding='utf-8') as f:
        return json.load(f)


def html_files():
    out = []
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in ('.git', 'admin', '__pycache__')]
        for fn in files:
            if not fn.endswith('.html') or fn == 'index.live.html':
                continue
            p = os.path.join(base, fn)
            with open(p, encoding='utf-8') as f:
                if '<!--FZMENU:START-->' in f.read():
                    out.append(p)
    return sorted(out)


def page_lang(path):
    rel = os.path.relpath(path, ROOT).replace(os.sep, '/')
    return 'en' if rel.startswith('en/') else 'ar'


def label(item, lang):
    v = (item.get('label_' + lang) or '').strip()
    if not v:
        v = (item.get('label_ar') or item.get('label_en') or '').strip()
    return v


def social_html(lang, links):
    parts = []
    for l in links.get('links', []):
        if l.get('place') != 'top' or l.get('show') is False:
            continue
        icon = l.get('icon') or ''
        if icon not in SOCIAL:
            continue
        path, en_name = SOCIAL[icon]
        name = (l.get('label') or '').strip() or en_name
        aria = name if lang == 'ar' else en_name
        url = (l.get('url') or '').strip()
        if not url:
            continue
        parts.append('<a href="%s" target="_blank" rel="me noopener noreferrer" aria-label="%s" title="%s">%s</a>'
                     % (url, aria, aria, FILL % path))
    if not parts:
        return ''
    return ('<div class="fz-mi fz-mi-soc"><span>%s</span><span class="fz-soc">%s</span></div>'
            % (SOC_LABEL[lang], ''.join(parts)))


def build_menu(lang, menu, links):
    out = []
    for it in menu.get('items', []):
        if it.get('show') is False:
            continue
        t = it.get('type') or 'page'
        lab = label(it, lang)
        if t == 'sep':
            out.append('<div class="fz-mi-sep"></div>')
        elif t == 'lang':
            href, hl, name = LANG_TARGET[lang]
            out.append('<a class="fz-mi" role="menuitem" href="%s" hreflang="%s" lang="%s">%s<span>%s</span></a>'
                       % (href, hl, hl, STROKE % ICONS['globe'], name))
        elif t == 'notify':
            out.append('<button class="fz-mi" role="menuitem" type="button" data-act="notify">%s<span>%s</span></button>'
                       '<p class="fz-note" hidden>%s</p>' % (STROKE % ICONS['bell'], lab or ('اشتراك التنبيه' if lang == 'ar' else 'Notifications'), NOTE[lang]))
        elif t == 'install':
            out.append('<button class="fz-mi" role="menuitem" type="button" data-act="install">%s<span>%s</span></button>'
                       % (STROKE % ICONS['download'], lab or ('تثبيت الموقع' if lang == 'ar' else 'Install the site')))
        elif t == 'share':
            out.append('<button class="fz-mi" role="menuitem" type="button" data-act="share">%s<span>%s</span></button>'
                       % (STROKE % ICONS['share'], lab or ('مشاركة الموقع' if lang == 'ar' else 'Share the site')))
        elif t == 'social':
            s = social_html(lang, links)
            if s:
                out.append(s)
        else:  # page / external
            url = (it.get('url') or '').strip()
            if not url:
                continue
            icon = it.get('icon') or ('person' if t == 'page' else 'link')
            if icon not in ICONS:
                icon = 'link'
            if t == 'page' and lang == 'en' and url.startswith('/') and not url.startswith('/en/'):
                if os.path.exists(os.path.join(ROOT, 'en', url.lstrip('/'))):
                    url = '/en' + url
            if t == 'external':
                out.append('<a class="fz-mi" role="menuitem" href="%s" target="_blank" rel="noopener noreferrer">%s<span>%s</span></a>'
                           % (url, STROKE % ICONS[icon], lab))
            else:
                out.append('<a class="fz-mi" role="menuitem" href="%s">%s<span>%s</span></a>'
                           % (url, STROKE % ICONS[icon], lab))
    return ''.join(out)


MENU_RE = re.compile(r'(<div class="fz-menu" id="fzMenu"[^>]*><!--FZMENU:START-->)(.*?)(<!--FZMENU:END-->)(</div>)', re.S)


def main():
    menu = load('menu.json')
    links = load('links.json')
    about = load('about.json')
    changed = []
    for p in html_files():
        lang = page_lang(p)
        with open(p, encoding='utf-8') as f:
            s = f.read()
        new = MENU_RE.sub(lambda m: m.group(1) + build_menu(lang, menu, links) + m.group(3) + m.group(4), s)
        # صفحة «عن فارس»
        rel = os.path.relpath(p, ROOT).replace(os.sep, '/')
        if rel in ('about.html', 'en/about.html'):
            title = (about.get('title_' + lang) or '').strip()
            bio = (about.get('bio_' + lang) or '').strip()
            if title:
                new = re.sub(r'(<h2 class="vp-title">)(.*?)(</h2>)', lambda m: m.group(1) + title + m.group(3), new, count=1, flags=re.S)
            if bio:
                new = re.sub(r'(<p class="cl-p ab-lead">)(.*?)(</p>)', lambda m: m.group(1) + bio + m.group(3), new, count=1, flags=re.S)
        if new != s:
            with open(p, 'w', encoding='utf-8') as f:
                f.write(new)
            changed.append(rel)
    print('updated %d file(s): %s' % (len(changed), ', '.join(changed) if changed else '-'))


if __name__ == '__main__':
    main()
