import type { InitialFormDefinition } from '@vshalpr/forms'

export const contactForm = {
  key: 'contact',
  name: 'Portfolio contact',
  status: 'active',
  fields: [
    { key: 'name', label: 'Name', type: 'text', required: true, maxLength: 120 },
    { key: 'email', label: 'Email', type: 'email', required: true, maxLength: 254 },
    { key: 'message', label: 'Message', type: 'textarea', required: true, maxLength: 5000 },
  ],
} satisfies InitialFormDefinition
