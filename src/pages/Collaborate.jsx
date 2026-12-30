import RequestForm from '../components/RequestForm'
import PhotoStage from '../components/PhotoStage'
import { suites } from '../data/suites'
import { sendCollabRequest } from '../lib/email'

const services = ['Custom software', 'Product build', 'Rollout and support']

export default function Collaborate() {
  const targets = [...suites.map((suite) => suite.name), ...services]

  return (
    <>
      <PhotoStage
        images={[{ src: '/images/collaborate.jpg', alt: 'A laptop open on a table in an empty office lounge' }]}
        active={0}
      />
      <section className="page-panel collab-page">
        <div>
          <p className="label">Collaborate</p>
          <h1>Request a collaboration.</h1>
          <p>
            Tell us whether you want to work on software or a service. We read every request
            and reply from the company inbox.
          </p>
          <img
            className="collab-page__photo"
            src="/images/collaborate.jpg"
            alt="A laptop open on a table in an empty office lounge"
          />
        </div>
        <RequestForm
          submitLabel="Send collaboration request"
          busyLabel="Sending…"
          successLabel="Request sent."
          onSubmit={(values) =>
            sendCollabRequest({
              intent: values.intent,
              target: values.target,
              name: values.name,
              email: values.email,
              message: values.message,
            })
          }
          fields={[
            {
              name: 'intent',
              label: 'I want to collaborate on',
              type: 'select',
              options: ['Software we already sell', 'A service we can build'],
            },
            {
              name: 'target',
              label: 'Software or service',
              type: 'select',
              options: targets,
            },
            { name: 'name', label: 'Your name', autoComplete: 'name', maxLength: 120 },
            { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', maxLength: 254 },
            { name: 'message', label: 'What should we know?', type: 'textarea', maxLength: 4000 },
          ]}
        />
      </section>
    </>
  )
}
