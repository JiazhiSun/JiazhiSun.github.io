---
show: true
width: 12
flow_layout: true
date: 2026-11-28 00:00:00 +0800
group: Research Resources
---

{% assign calendar_path = '/assets/calendars/Hydrology_Conferences.ics' | relative_url %}
<link rel="stylesheet" href="{{ '/assets/css/conference-calendar.css' | relative_url }}">
<script defer src="{{ '/assets/js/conference-calendar.js' | relative_url }}"></script>
<div class="p-4" id="conference-calendar" data-feed="{{ calendar_path }}">
    <h2>Hydrology and Groundwater Conference Calendar</h2>
    <p>Conference dates and deadlines for abstract submission, travel support, and early registration.</p>
    <p class="small text-muted">Dates are checked weekly. Deadline times are shown in China Standard Time.</p>
    <a class="btn btn-primary mr-2 mb-2" href="webcal://jiazhisun.github.io{{ calendar_path }}">Subscribe in Apple Calendar</a>
    <a class="btn btn-outline-primary mb-2" href="{{ calendar_path }}" download>Download .ics</a>
    <p data-status role="status">Loading conference dates…</p>
    <div class="conference-layout mt-3" hidden>
        <section aria-label="Monthly calendar">
            <div class="conference-month-nav">
                <button type="button" class="btn btn-sm btn-outline-secondary" data-month-step="-1" aria-label="Previous month">&lsaquo;</button>
                <h3 class="h5 mb-0" data-month aria-live="polite"></h3>
                <button type="button" class="btn btn-sm btn-outline-secondary" data-month-step="1" aria-label="Next month">&rsaquo;</button>
            </div>
            <table class="conference-grid" aria-label="Conference dates by day">
                <thead><tr><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th><th>Sat</th><th>Sun</th></tr></thead>
                <tbody></tbody>
            </table>
        </section>
        <section aria-labelledby="conference-list-title">
            <h3 class="h5" id="conference-list-title">Conferences and deadlines</h3>
            <div class="conference-agenda" tabindex="0" role="region" aria-labelledby="conference-list-title"></div>
        </section>
    </div>
    <noscript><p>Enable JavaScript to view the calendar here, or download the .ics file above.</p></noscript>
</div>
