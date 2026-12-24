(() => {
  const whatsappBase = 'https://wa.me/919467496725';
  const accessKeyMeta = document.querySelector('meta[name="web3forms-access-key"]');
  const accessKey = accessKeyMeta ? accessKeyMeta.content.trim() : '';
  const propertyTypes = {
    residential: 'Residential home',
    commercial: 'Office or commercial space',
    industrial: 'Industrial or factory site',
    plot: 'Plot or property under consideration'
  };
  const consultationFormats = {
    online: 'Online plan review · India and worldwide',
    onsite_hisar: 'On-site visit · Hisar',
    onsite_delhi_ncr: 'On-site visit · Delhi-NCR'
  };
  const params = new URLSearchParams(window.location.search);

  document.querySelectorAll('[data-lead-brief]').forEach((form) => {
    const details = form.querySelector('[data-lead-details]');
    const share = form.querySelector('[data-lead-share]');
    const summary = form.querySelector('[data-lead-summary]');
    const whatsapp = form.querySelector('[data-lead-whatsapp]');
    const edit = form.querySelector('[data-lead-edit]');
    const status = form.querySelector('[data-lead-status]');
    const submit = form.querySelector('button[type="submit"]');
    const propertyField = form.elements.namedItem('property_type');
    const areaField = form.elements.namedItem('approx_area');

    if (!details || !share || !summary || !whatsapp || !edit || !status || !submit || !propertyField || !areaField) {
      throw new Error(`Lead brief form "${form.id || 'unnamed'}" is missing required markup.`);
    }

    const property = params.get('property_type');
    if (property && propertyTypes[property]) propertyField.value = propertyTypes[property];
    const area = params.get('area_sq_ft');
    if (area && /^\d+$/.test(area)) areaField.value = `${Number(area).toLocaleString('en-IN')} sq ft`;

    const prepareWhatsApp = (values) => {
      const message = [
        'Hi Devagya Vastu, I would like to discuss a Vastu and spatial-design review.',
        `Name: ${values.name}`,
        `City / country: ${values.city_country}`,
        `Property type: ${values.property_type}`,
        `Approximate area: ${values.approx_area}`,
        consultationFormats[params.get('consultation_format')] ? `Preferred consultation format: ${consultationFormats[params.get('consultation_format')]}` : '',
        params.get('currency') === 'USD' || params.get('currency') === 'INR'
          ? `Preferred fee currency: ${params.get('currency')}`
          : '',
        'I will attach my floor plan directly in this WhatsApp chat.'
      ].filter(Boolean).join('\n');

      whatsapp.dataset.waMessage = message;
      whatsapp.href = `${whatsappBase}?text=${encodeURIComponent(message)}`;
      summary.textContent = `${values.property_type} · ${values.city_country} · ${values.approx_area}. Your floor plan stays on your device until you attach it in WhatsApp.`;
      form.dataset.activeToolState = `${values.property_type} · ${values.city_country}`;
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity() || submit.disabled) return;

      const formValues = new FormData(form);
      const values = {
        name: String(formValues.get('name') || '').trim(),
        city_country: String(formValues.get('city_country') || '').trim(),
        property_type: String(formValues.get('property_type') || '').trim(),
        approx_area: String(formValues.get('approx_area') || '').trim()
      };
      prepareWhatsApp(values);
      details.hidden = true;
      share.hidden = false;
      whatsapp.focus();

      if (!accessKey) {
        status.classList.add('is-error');
        status.textContent = 'Your WhatsApp brief is ready. Online lead submission is not configured yet; please send the brief in WhatsApp.';
        document.dispatchEvent(new CustomEvent('devagya:tool-interaction', {
          detail: { event: 'lead_brief_prepared', form_id: form.id || 'lead-brief' }
        }));
        return;
      }

      submit.disabled = true;
      status.classList.remove('is-error', 'is-success');
      status.textContent = 'Sending your brief securely…';
      const payload = new FormData();
      payload.append('access_key', accessKey);
      payload.append('subject', `New project enquiry from ${values.name}`);
      payload.append('name', values.name);
      payload.append('city_country', values.city_country);
      payload.append('property_type', values.property_type);
      payload.append('approx_area', values.approx_area);
      payload.append('message', [
        `Name: ${values.name}`,
        `City / country: ${values.city_country}`,
        `Property type: ${values.property_type}`,
        `Approximate area: ${values.approx_area}`,
        consultationFormats[params.get('consultation_format')]
          ? `Preferred consultation format: ${consultationFormats[params.get('consultation_format')]}`
          : '',
        params.get('currency') === 'USD' || params.get('currency') === 'INR'
          ? `Preferred fee currency: ${params.get('currency')}`
          : ''
      ].filter(Boolean).join('\n'));
      if (consultationFormats[params.get('consultation_format')]) {
        payload.append('preferred_consultation_format', consultationFormats[params.get('consultation_format')]);
      }
      if (params.get('currency') === 'USD' || params.get('currency') === 'INR') {
        payload.append('preferred_fee_currency', params.get('currency'));
      }

      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: payload,
        headers: { Accept: 'application/json' },
        signal: controller.signal
      })
        .then((response) => response.json().then((result) => ({ response, result })))
        .then(({ response, result }) => {
          if (!response.ok || !result.success) {
            throw new Error(result.message || `Lead submission failed with status ${response.status}.`);
          }
          status.classList.add('is-success');
          status.textContent = 'Your brief has been sent. You can also attach your floor plan in WhatsApp for the review conversation.';
          document.dispatchEvent(new CustomEvent('devagya:form-success', {
            detail: { form: form.id || 'lead-brief' }
          }));
        })
        .catch((error) => {
          status.classList.add('is-error');
          status.textContent = error.name === 'AbortError'
            ? 'The online submission timed out. Your WhatsApp brief is ready; please send it there instead.'
            : 'The online submission did not go through. Your WhatsApp brief is ready; please send it there instead.';
          console.warn('Consultation lead submission failed.', error);
        })
        .then(() => {
          window.clearTimeout(timeout);
          submit.disabled = false;
        });
    });

    edit.addEventListener('click', () => {
      share.hidden = true;
      details.hidden = false;
      status.textContent = '';
      status.classList.remove('is-error', 'is-success');
      details.querySelector('input, select, textarea').focus();
    });
  });
})();
