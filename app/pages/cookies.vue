<template>
  <div class="subpage">
    <article class="subpage-article">
        <h1 class="subpage-title cookies-title">Cookie &amp; privacy policy</h1>
        <p class="cookies-updated">Last updated: June 2026</p>

        <!-- 1. What are cookies -->
        <section class="cookies-section">
          <h2 class="section-heading">What are cookies?</h2>
          <p class="body-text">
            Cookies are small text files placed on your device when you visit a website.
            We also use <em>localStorage</em> — a similar browser storage mechanism — to remember
            your preferences. This policy covers both.
          </p>
        </section>

        <!-- 2. Cookies we use -->
        <section class="cookies-section">
          <h2 class="section-heading">Cookies we use</h2>
          <p class="body-text">
            We keep our use of cookies to a minimum. Below is the full list.
          </p>
          <div class="cookie-table-wrap" tabindex="0" role="region" aria-label="Cookies we use">
            <table class="cookie-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Purpose</th>
                  <th>Retention</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>cookie_consent</code></td>
                  <td><span class="badge badge-essential">Essential</span></td>
                  <td>Stores your cookie preference (accepted / rejected) so we don’t ask again.</td>
                  <td>Until you clear it or change your choice</td>
                </tr>
                <tr>
                  <td><code>pt_closed_ads</code></td>
                  <td><span class="badge badge-essential">Essential</span></td>
                  <td>Remembers the ads you closed, in session storage, so they stay closed during your visit.</td>
                  <td>Until you close the browser tab</td>
                </tr>
                <tr>
                  <td><code>_ga</code></td>
                  <td><span class="badge badge-analytics">Analytics</span></td>
                  <td>Google Analytics 4 — distinguishes unique users. Only set if you accept analytics cookies.</td>
                  <td>2 years</td>
                </tr>
                <tr>
                  <td><code>_ga_*</code></td>
                  <td><span class="badge badge-analytics">Analytics</span></td>
                  <td>Google Analytics 4 — maintains session state. Only set if you accept analytics cookies.</td>
                  <td>2 years</td>
                </tr>
                <tr>
                  <td><code>_gid</code></td>
                  <td><span class="badge badge-analytics">Analytics</span></td>
                  <td>Google Analytics — distinguishes users within a session. Only set if you accept analytics cookies.</td>
                  <td>24 hours</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="body-text body-text--note">
            Analytics cookies are only placed after you explicitly accept them. If you reject
            non-essential cookies, only the <code>cookie_consent</code> preference and the ads you
            closed are stored.
          </p>
        </section>

        <!-- 3. Data controller -->
        <section class="cookies-section">
          <h2 class="section-heading">Data controller</h2>
          <p class="body-text">
            The data controller for PublicTransport.is is:
          </p>
          <address class="body-text cookies-address">
            <strong>Hjólafærni á Íslandi</strong><br>
            <a href="https://www.hjolafaerni.is" target="_blank" rel="noopener" class="text-link">www.hjolafaerni.is<span class="sr-only"> (opens in a new tab)</span></a><br>
            Email: <a href="mailto:info@hjolafaerni.is" class="text-link">info@hjolafaerni.is</a>
          </address>
          <p class="body-text">
            Google Analytics data is processed by Google Ireland Limited under
            the EU–US Data Privacy Framework. For more information see
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener" class="text-link">Google’s privacy policy<span class="sr-only"> (opens in a new tab)</span></a>.
          </p>
        </section>

        <!-- 4. GDPR rights -->
        <section class="cookies-section">
          <h2 class="section-heading">Your rights under GDPR</h2>
          <p class="body-text">
            If you are located in the European Economic Area, you have the following rights
            regarding your personal data:
          </p>
          <ul class="rights-list">
            <li><strong>Access</strong> — request a copy of the data we hold about you.</li>
            <li><strong>Rectification</strong> — request correction of inaccurate data.</li>
            <li><strong>Erasure</strong> — request deletion of your data (“right to be forgotten”).</li>
            <li><strong>Restriction</strong> — request that we limit how we process your data.</li>
            <li><strong>Portability</strong> — receive your data in a structured, machine-readable format.</li>
            <li><strong>Objection</strong> — object to processing based on legitimate interest.</li>
            <li><strong>Withdraw consent</strong> — withdraw analytics consent at any time (see below). This does not affect the lawfulness of processing before withdrawal.</li>
          </ul>
          <p class="body-text">
            To exercise any of these rights, contact us at
            <a href="mailto:info@hjolafaerni.is" class="text-link">info@hjolafaerni.is</a>.
            You also have the right to lodge a complaint with the
            <a href="https://www.personuvernd.is" target="_blank" rel="noopener" class="text-link">Icelandic Data Protection Authority (Persónuvernd)<span class="sr-only"> (opens in a new tab)</span></a>.
          </p>
        </section>

        <!-- 5. Change your choice -->
        <section class="cookies-section">
          <h2 class="section-heading">Change your cookie preference</h2>
          <p class="body-text">
            You can withdraw or change your consent at any time by selecting the button below.
            Analytics stops at once, its cookies are deleted and the consent banner asks you again.
          </p>
          <button class="btn-reset" @click="resetConsent">
            Reset cookie preference
          </button>
          <!-- In the page from the start, so the change of text is announced. -->
          <p class="cookies-reset-done" role="status">{{ resetDone ? 'Preference cleared. Choose again in the cookie banner.' : '' }}</p>
        </section>

        <!-- 6. Contact -->
        <section>
          <h2 class="section-heading">Contact</h2>
          <p class="body-text">
            For any questions about this policy or your data, email us at
            <a href="mailto:info@hjolafaerni.is" class="text-link">info@hjolafaerni.is</a>.
          </p>
        </section>

    </article>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { storeConsent, useConsentBanner } from '~/composables/useConsent'

const resetDone = ref(false)

useSeoMeta({
  title: 'Cookie & privacy policy | PublicTransport.is',
  description: 'How PublicTransport.is uses cookies and browser storage, and how to change your choice.',
})

const bannerVisible = useConsentBanner()

function resetConsent() {
  storeConsent(null)
  bannerVisible.value = true
  resetDone.value = true
}
</script>

<style scoped>
.cookies-title {
  margin-bottom: var(--space-2);
}

.cookies-updated {
  margin: 0 0 var(--space-6);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.cookies-section {
  max-width: var(--measure);
  margin-bottom: var(--space-6);
}

.cookies-section:last-child {
  margin-bottom: 0;
}

.section-heading {
  margin: 0 0 var(--space-3);
  font-size: var(--text-xl);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-snug);
}

.body-text {
  margin: 0 0 var(--space-4);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
  color: var(--color-text);
  overflow-wrap: break-word;
}

.body-text--note {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.cookies-address {
  font-style: normal;
  padding-left: var(--space-4);
  border-left: 2px solid var(--color-border);
}

.text-link {
  color: var(--color-text);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.15em;
  overflow-wrap: anywhere;
}

@media (hover: hover) {
  .text-link:hover {
    text-decoration-thickness: 2px;
  }
}

/* Cookie table: scrolls sideways inside its own box on narrow screens */
.cookie-table-wrap {
  overflow-x: auto;
  margin-bottom: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.cookie-table {
  width: 100%;
  min-width: 32rem;
  border-collapse: collapse;
  font-size: var(--text-sm);
  line-height: var(--leading-snug);
}

.cookie-table th {
  padding: var(--space-2) var(--space-3);
  text-align: left;
  font-weight: var(--weight-semibold);
  background: var(--color-surface-subtle);
  border-bottom: 1px solid var(--color-border);
  white-space: nowrap;
}

.cookie-table td {
  padding: var(--space-3);
  vertical-align: top;
  border-bottom: 1px solid var(--color-border);
}

.cookie-table tr:last-child td {
  border-bottom: none;
}

.badge {
  display: inline-block;
  padding: 0 var(--space-2);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  line-height: 1.6;
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-full);
  white-space: nowrap;
}

.badge-essential {
  background: var(--color-surface-subtle);
}

.badge-analytics {
  background: var(--color-surface);
}

code {
  font-family: var(--font-mono);
  font-size: 0.875em;
  padding: 0 var(--space-1);
  background: var(--color-surface-subtle);
  border-radius: var(--radius-sm);
}

.rights-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0 0 var(--space-4);
  padding: 0;
  list-style: none;
}

.rights-list li {
  position: relative;
  padding-left: var(--space-5);
  line-height: var(--leading-normal);
}

.rights-list li::before {
  content: '–';
  position: absolute;
  left: 0;
  color: var(--color-text-muted);
}

.btn-reset {
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-5);
  font: inherit;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .btn-reset:hover {
    background: var(--color-surface-hover);
  }
}

.cookies-reset-done {
  margin: var(--space-3) 0 0;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
}
</style>
