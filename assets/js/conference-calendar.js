(() => {
    const root = document.querySelector('#conference-calendar');
    if (!root) return;

    const timeZone = 'Asia/Shanghai';
    const dayFormat = new Intl.DateTimeFormat('en-CA', {
        timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    });
    const monthFormat = new Intl.DateTimeFormat('en', {
        timeZone: 'UTC', month: 'long', year: 'numeric',
    });
    const dateFormat = new Intl.DateTimeFormat('en', {
        timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric',
    });
    const timeFormat = new Intl.DateTimeFormat('en-GB', {
        timeZone, hour: '2-digit', minute: '2-digit',
    });
    const deadlineNames = {
        '摘要截止': 'Abstract deadline',
        '差旅资助截止': 'Travel support deadline',
        '摘要与资助截止': 'Abstract and travel support deadline',
        '早鸟注册截止': 'Early registration deadline',
    };

    const dayKey = date => {
        const parts = Object.fromEntries(dayFormat.formatToParts(date).map(({ type, value }) => [type, value]));
        return `${parts.year}-${parts.month}-${parts.day}`;
    };
    const dateKey = date => date.toISOString().slice(0, 10);
    const addDays = (key, days) => {
        const date = new Date(key);
        date.setUTCDate(date.getUTCDate() + days);
        return dateKey(date);
    };
    const unescapeText = value => value.replace(/\\([nN,;\\])/g, (_, char) =>
        char.toLowerCase() === 'n' ? '\n' : char);
    const readDate = value => {
        const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})Z)?$/.exec(value);
        if (!match) return null;
        const [, year, month, day, hour, minute, second] = match;
        const key = `${year}-${month}-${day}`;
        if (!hour) return { key };
        const instant = new Date(`${key}T${hour}:${minute}:${second}Z`);
        return { key: dayKey(instant), time: timeFormat.format(instant) };
    };

    function readEvents(feed) {
        const unfolded = feed.replace(/\r?\n[ \t]/g, '');
        return Array.from(unfolded.matchAll(/^BEGIN:VEVENT\r?\n([\s\S]*?)^END:VEVENT\r?$/gm), ([, block]) => {
            const fields = Object.fromEntries(block.split(/\r?\n/).flatMap(line => {
                const match = /^([\w-]+)(?:;[^:]*)?:(.*)$/.exec(line);
                return match ? [[match[1], unescapeText(match[2])]] : [];
            }));
            const start = readDate(fields.DTSTART);
            if (!start || !fields.SUMMARY || !fields.UID) return null;
            const [, prefix, name] = /^(?:\[([^\]]+)\]\s*)?(.*)$/.exec(fields.SUMMARY);
            const end = readDate(fields.DTEND);
            const url = /^https?:\/\//i.test(fields.URL || '') ? fields.URL : null;
            return {
                group: fields['X-CONFERENCE-ID'] || fields.UID.split('@')[0].replace(
                    /-(?:abstract(?:-support)?|support|early(?:-bird)?|registration|deadline)$/, ''),
                name, deadline: deadlineNames[prefix] || prefix,
                start: start.key, time: start.time,
                end: end && !start.time ? addDays(end.key, -1) : start.key,
                location: fields.LOCATION, url,
            };
        }).filter(Boolean).sort((a, b) => a.start.localeCompare(b.start) || (a.time || '').localeCompare(b.time || ''));
    }

    function renderAgenda(events) {
        const agenda = root.querySelector('.conference-agenda');
        const groups = new Map();
        events.forEach(event => {
            if (!groups.has(event.group)) groups.set(event.group, []);
            groups.get(event.group).push(event);
        });
        let index = 0;
        for (const group of groups.values()) {
            const meeting = group.find(event => !event.deadline);
            const section = document.createElement('details');
            section.id = `conference-agenda-${++index}`;
            const heading = document.createElement('summary');
            heading.textContent = (meeting || group[0]).name;
            const list = document.createElement('ul');
            for (const event of group) {
                event.anchor = section.id;
                const item = document.createElement('li');
                const start = dateFormat.format(new Date(event.start));
                const end = event.end !== event.start ? ` to ${dateFormat.format(new Date(event.end))}` : '';
                const label = event.deadline || 'Conference';
                const link = document.createElement(event.url ? 'a' : 'span');
                if (event.url) link.href = event.url;
                link.textContent = label;
                item.append(link, ` · ${start}${end}${event.time ? ` · ${event.time}` : ''}${event.location ? ` · ${event.location}` : ''}`);
                list.append(item);
            }
            section.append(heading, list);
            agenda.append(section);
        }
    }

    function renderMonth(month, events) {
        root.querySelector('[data-month]').textContent = monthFormat.format(month);
        const body = root.querySelector('tbody');
        body.replaceChildren();
        const first = dateKey(month);
        const offset = (month.getUTCDay() + 6) % 7;
        const days = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
        for (let index = 0; index < Math.ceil((offset + days) / 7) * 7; index++) {
            if (index % 7 === 0) body.insertRow();
            const cell = body.rows[body.rows.length - 1].insertCell();
            const day = index - offset + 1;
            if (day < 1 || day > days) continue;
            cell.textContent = day;
            const key = addDays(first, day - 1);
            for (const event of events.filter(item => item.start <= key && key <= item.end)) {
                const link = document.createElement('a');
                link.href = `#${event.anchor}`;
                link.classList.toggle('is-deadline', Boolean(event.deadline));
                link.textContent = event.deadline ? `${event.name} · ${event.deadline}` : event.name;
                link.addEventListener('click', () => { document.getElementById(event.anchor).open = true; });
                cell.append(link);
            }
        }
    }

    const status = root.querySelector('[data-status]');
    fetch(root.dataset.feed, { cache: 'no-cache' })
        .then(response => {
            if (!response.ok) throw new Error('Calendar feed unavailable');
            return response.text();
        })
        .then(feed => {
            const events = readEvents(feed);
            if (!events.length) throw new Error('Calendar feed contains no readable events');
            const today = dayKey(new Date());
            const nextEvent = events.find(event => event.end >= today);
            const firstMonth = nextEvent && nextEvent.start > today ? nextEvent.start : today;
            const month = new Date(`${firstMonth.slice(0, 7)}-01`);
            renderAgenda(events);
            renderMonth(month, events);
            root.querySelectorAll('[data-month-step]').forEach(button => {
                button.addEventListener('click', () => {
                    month.setUTCMonth(month.getUTCMonth() + Number(button.dataset.monthStep));
                    renderMonth(month, events);
                });
            });
            root.querySelector('.conference-layout').hidden = false;
            status.hidden = true;
        })
        .catch(() => { status.textContent = 'The calendar could not load. You can still try downloading the .ics file.'; });
})();
