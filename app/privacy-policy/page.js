
const LAST_UPDATED = "December 21, 2026";

export const metadata = {
  title: "Privacy Policy | LeadPilot",
  description:
    "Learn how LeadPilot collects, uses, stores, and protects your information.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-white px-6 py-12 text-slate-800">
      <article className="mx-auto max-w-4xl">
        <header className="mb-12 border-b border-slate-200 pb-8">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-600">
            LeadPilot
          </p>

          <h1 className="mb-4 text-4xl font-bold tracking-tight text-slate-950">
            Privacy Policy
          </h1>

          <p className="text-sm text-slate-500">
            Last updated: {LAST_UPDATED}
          </p>

          <p className="mt-6 leading-7 text-slate-600">
            This Privacy Policy explains how LeadPilot collects, uses,
            stores, and protects information when you use our CRM
            platform and connected services.
          </p>
        </header>

        <div className="space-y-10 leading-7">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              1. Information We Collect
            </h2>
            <p>
              Depending on how you use LeadPilot, we may collect:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                Account information, including your name, email
                address, company name, and website where provided.
              </li>
              <li>
                Instagram professional account information, such
                as account ID, username, and information authorized
                through Instagram Business Login.
              </li>
              <li>
                Instagram comments and related information, such
                as comment text, commenter username, comment ID,
                and media information, where authorized.
              </li>
              <li>
                CRM information, including leads, contacts,
                customer records, activities, and deals entered
                or managed through the platform.
              </li>
              <li>
                Technical and operational information needed to
                maintain platform security and functionality.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              2. How We Use Information
            </h2>
            <p>We use collected information to:</p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>Provide and operate LeadPilot CRM services.</li>
              <li>Connect and manage authorized social media accounts.</li>
              <li>Receive and process eligible Instagram interactions.</li>
              <li>Identify potential sales leads from relevant interactions.</li>
              <li>Help users organize and manage customer relationships.</li>
              <li>Maintain security, prevent abuse, and improve our services.</li>
            </ul>
            <p className="mt-3">
              We do not sell personal information collected through
              LeadPilot to third parties.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              3. Instagram Data
            </h2>
            <p>
              When a user connects an Instagram professional account,
              LeadPilot accesses information permitted by the
              permissions granted to the application.
            </p>
            <p className="mt-3">
              This information is used to provide the Instagram
              integration, process eligible comments, and support
              lead acquisition and customer relationship management.
            </p>
            <p className="mt-3">
              LeadPilot does not claim ownership of Instagram data.
              Instagram data remains subject to Meta&apos;s applicable
              terms and policies.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              4. Data Retention
            </h2>
            <p>
              LeadPilot retains information only for as long as
              reasonably necessary to provide its services,
              meet operational requirements, and comply with
              applicable obligations.
            </p>
            <p className="mt-3">
              Instagram comment content identified as not
              qualifying as a potential lead is scheduled for
              deletion within 24 hours after classification.
              Minimal operational metadata may be retained where
              necessary for webhook processing, deduplication,
              security, and system reliability.
            </p>
            <p className="mt-3">
              Comments identified as qualified leads may be retained
              as part of the relevant lead history while needed
              to provide the CRM service or meet applicable obligations.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              5. Data Sharing and Service Providers
            </h2>
            <p>
              We may use trusted service providers to support
              hosting, database storage, email delivery, security,
              and platform operations.
            </p>
            <p className="mt-3">
              Information may also be processed by Meta when you
              use Instagram-connected features, in accordance
              with Meta&apos;s applicable policies.
            </p>
            <p className="mt-3">
              We do not share personal information with third
              parties for their independent advertising purposes.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              6. Data Security
            </h2>
            <p>
              We use reasonable technical and organizational
              safeguards designed to protect information against
              unauthorized access, disclosure, alteration, or loss.
              However, no internet-based service can guarantee
              absolute security.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              7. Account Disconnection and Data Deletion
            </h2>
            <p>
              Users may disconnect their Instagram account through
              the available connected-channel settings in LeadPilot.
              Disconnecting an account stops the integration from
              accessing that account through the disconnected connection.
            </p>
            <p className="mt-3">
              Users may also request deletion of personal information
              associated with their account, subject to applicable
              legal and operational retention requirements.
            </p>
            <p className="mt-3">
              To request access, correction, or deletion of information,
              contact us using the details below.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              8. Your Privacy Rights
            </h2>
            <p>
              Depending on applicable law, you may have rights to
              request access to, correction of, or deletion of your
              personal information, and to object to or restrict
              certain processing.
            </p>
            <p className="mt-3">
              You may contact us to exercise these rights.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              9. International Data Processing
            </h2>
            <p>
              Information may be processed or stored in countries
              other than the country where you live, depending on
              the infrastructure and service providers used to
              operate LeadPilot.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              10. Changes to This Policy
            </h2>
            <p>
              We may update this Privacy Policy as LeadPilot evolves
              or when required by applicable law. Updates will be
              published on this page with a revised update date.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="mb-3 text-xl font-semibold text-slate-950">
              11. Contact Us
            </h2>
            <p>
              For privacy questions, data access requests, or
              deletion requests, contact the LeadPilot team:
            </p>
            <p className="mt-3 font-medium text-indigo-700">
              <a href="mailto:adenugaomoyele7@gmail.com">
                adenugaomoyele7@gmail.com
              </a>
            </p>
          </section>
        </div>

        <footer className="mt-12 border-t border-slate-200 pt-6 text-sm text-slate-500">
          © {new Date().getFullYear()} LeadPilot. All rights reserved.
        </footer>
      </article>
    </main>
  );
}
