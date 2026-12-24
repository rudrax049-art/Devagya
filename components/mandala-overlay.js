(() => {
  const canvas = document.getElementById('overlayCanvas');
  if (!canvas) return;

  const context = canvas.getContext('2d');
  const fileInput = document.getElementById('overlayFile');
  const fileName = document.getElementById('overlayFileName');
  const status = document.getElementById('overlayStatus');
  const rotationInput = document.getElementById('overlayRotation');
  const opacityInput = document.getElementById('overlayOpacity');
  const sizeInput = document.getElementById('overlaySize');
  const rotationValue = document.getElementById('overlayRotationValue');
  const opacityValue = document.getElementById('overlayOpacityValue');
  const sizeValue = document.getElementById('overlaySizeValue');
  const saveButton = document.getElementById('saveOverlay');
  const resetButton = document.getElementById('resetOverlay');
  const modeButtons = Array.from(document.querySelectorAll('[data-overlay-mode]'));
  const whatsappLink = document.getElementById('overlayWhatsApp');
  const width = canvas.width;
  const height = canvas.height;
  const zones = [
    ['N', 'Water / wealth'], ['NNE', 'Health'], ['NE', 'Clarity'], ['ENE', 'Freshness'],
    ['E', 'Social'], ['ESE', 'Churning'], ['SE', 'Fire'], ['SSE', 'Confidence'],
    ['S', 'Rest'], ['SSW', 'Release'], ['SW', 'Stability'], ['WSW', 'Savings'],
    ['W', 'Gains'], ['WNW', 'Release'], ['NW', 'Support'], ['NNW', 'Attraction']
  ];
  const entrances = [
    'N5', 'N6', 'N7', 'N8',
    'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8',
    'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8',
    'W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8',
    'N1', 'N2', 'N3', 'N4'
  ];
  let planImage = null;
  let mode = '16';
  let rotation = 0;
  let opacity = 75;
  let size = 78;
  let centerX = width / 2;
  let centerY = height / 2;
  let pointerId = null;
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  const emit = (event, details = {}) => {
    document.dispatchEvent(new CustomEvent('devagya:tool-interaction', {
      detail: Object.assign({ event }, details)
    }));
  };

  const drawSample = () => {
    context.fillStyle = '#F7F5F0';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = 'rgba(44, 74, 62, .08)';
    context.lineWidth = 1;
    for (let x = 0; x <= width; x += 40) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, height);
      context.stroke();
    }
    for (let y = 0; y <= height; y += 40) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }
    const padX = 170;
    const padY = 120;
    const planWidth = width - padX * 2;
    const planHeight = height - padY * 2;
    context.fillStyle = '#FFFFFF';
    context.strokeStyle = '#2C4A3E';
    context.lineWidth = 3;
    context.fillRect(padX, padY, planWidth, planHeight);
    context.strokeRect(padX, padY, planWidth, planHeight);
    context.strokeStyle = '#7D8781';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(padX + planWidth * .45, padY);
    context.lineTo(padX + planWidth * .45, padY + planHeight);
    context.moveTo(padX, padY + planHeight * .5);
    context.lineTo(padX + planWidth, padY + planHeight * .5);
    context.stroke();
    context.fillStyle = 'rgba(30, 36, 33, .55)';
    context.textAlign = 'center';
    context.font = '600 19px "Plus Jakarta Sans", Arial, sans-serif';
    context.fillText('SAMPLE LAYOUT · LOAD A PLAN FROM YOUR DEVICE', width / 2, padY - 28);
    context.font = '500 16px "Plus Jakarta Sans", Arial, sans-serif';
    context.fillText('Room A', padX + planWidth * .22, padY + planHeight * .25);
    context.fillText('Living / hall', padX + planWidth * .72, padY + planHeight * .25);
    context.fillText('Kitchen / room B', padX + planWidth * .22, padY + planHeight * .75);
    context.fillText('Main bedroom', padX + planWidth * .72, padY + planHeight * .75);
  };

  const drawPlan = () => {
    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, width, height);
    if (!planImage) {
      drawSample();
      return;
    }
    const scale = Math.min((width * .94) / planImage.naturalWidth, (height * .94) / planImage.naturalHeight);
    const imageWidth = planImage.naturalWidth * scale;
    const imageHeight = planImage.naturalHeight * scale;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(planImage, (width - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight);
  };

  const drawZones = (radius) => {
    const step = (Math.PI * 2) / zones.length;
    const start = -Math.PI / 2 - step / 2;
    zones.forEach((zone, index) => {
      const startAngle = start + index * step;
      const endAngle = startAngle + step;
      context.beginPath();
      context.moveTo(0, 0);
      context.arc(0, 0, radius, startAngle, endAngle);
      context.closePath();
      context.fillStyle = index % 4 === 0 ? 'rgba(176, 141, 87, .18)' : 'rgba(44, 74, 62, .12)';
      context.fill();
      context.strokeStyle = 'rgba(44, 74, 62, .68)';
      context.lineWidth = index % 4 === 0 ? 2 : 1;
      context.stroke();

      const middle = startAngle + step / 2;
      const labelRadius = radius * .67;
      context.save();
      context.translate(Math.cos(middle) * labelRadius, Math.sin(middle) * labelRadius);
      context.rotate(-rotation * Math.PI / 180);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = '#1E2421';
      context.font = `700 ${Math.max(11, Math.round(radius * .07))}px "Plus Jakarta Sans", Arial, sans-serif`;
      context.fillText(zone[0], 0, -7);
      context.font = `500 ${Math.max(8, Math.round(radius * .035))}px "Plus Jakarta Sans", Arial, sans-serif`;
      context.fillText(zone[1], 0, 10);
      context.restore();
    });
  };

  const drawEntrances = (outerRadius, innerRadius) => {
    const step = (Math.PI * 2) / entrances.length;
    const start = -Math.PI / 2;
    entrances.forEach((entrance, index) => {
      const startAngle = start + index * step;
      const endAngle = startAngle + step;
      context.beginPath();
      context.arc(0, 0, outerRadius, startAngle, endAngle);
      context.arc(0, 0, innerRadius, endAngle, startAngle, true);
      context.closePath();
      context.fillStyle = index % 2 ? 'rgba(255, 255, 255, .35)' : 'rgba(44, 74, 62, .12)';
      context.fill();
      context.strokeStyle = 'rgba(44, 74, 62, .7)';
      context.lineWidth = 1;
      context.stroke();
      const middle = startAngle + step / 2;
      const labelRadius = (outerRadius + innerRadius) / 2;
      context.save();
      context.translate(Math.cos(middle) * labelRadius, Math.sin(middle) * labelRadius);
      context.rotate(-rotation * Math.PI / 180);
      context.fillStyle = '#1E2421';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = `700 ${Math.max(9, Math.round(outerRadius * .045))}px "Plus Jakarta Sans", Arial, sans-serif`;
      context.fillText(entrance, 0, 0);
      context.restore();
    });
  };

  const render = () => {
    drawPlan();
    const radius = Math.min(width, height) * .43 * size / 100;
    context.save();
    context.globalAlpha = opacity / 100;
    context.translate(centerX, centerY);
    context.rotate(rotation * Math.PI / 180);
    if (mode === '16') {
      drawZones(radius);
    } else {
      drawEntrances(radius, radius * .64);
    }
    context.beginPath();
    context.moveTo(0, -radius - 24);
    context.lineTo(-9, -radius - 5);
    context.lineTo(9, -radius - 5);
    context.closePath();
    context.fillStyle = '#B89B72';
    context.fill();
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, -radius - 5);
    context.strokeStyle = '#B89B72';
    context.lineWidth = 2.5;
    context.stroke();
    context.beginPath();
    context.arc(0, 0, Math.max(8, radius * .035), 0, Math.PI * 2);
    context.fillStyle = '#B89B72';
    context.fill();
    context.strokeStyle = '#FFFFFF';
    context.lineWidth = 2;
    context.stroke();
    context.restore();

    whatsappLink.dataset.waMessage = `Hi Devagya Vastu, I created a local floor-plan overlay using the ${mode === '16' ? '16-zone Vastu Chakra' : '32-entrance grid'} tool. I would like to ask about a paid expert review. I will attach the plan or saved preview image directly in this WhatsApp chat.`;
  };

  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      status.textContent = 'Choose a JPG, PNG or WebP image.';
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      status.textContent = 'Choose an image smaller than 20 MB.';
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      status.textContent = 'This image could not be read. Try another local image file.';
    };
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => {
        status.textContent = 'This image could not be opened. Try another JPG, PNG or WebP file.';
      };
      image.onload = () => {
        if (image.naturalWidth * image.naturalHeight > 60000000) {
          status.textContent = 'This image is very large. Resize it to under 60 megapixels and try again.';
          return;
        }
        planImage = image;
        fileName.textContent = file.name;
        status.textContent = 'Floor plan loaded in this browser only. No image was uploaded.';
        render();
        emit('overlay_plan_uploaded', { tool: 'mandala_overlay', file_type: file.type });
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

  modeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      mode = button.dataset.overlayMode;
      modeButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      render();
      emit('overlay_mode_selected', { mode });
    });
  });

  rotationInput.addEventListener('input', () => {
    rotation = Number(rotationInput.value);
    rotationValue.textContent = `${rotation}°`;
    render();
  });
  opacityInput.addEventListener('input', () => {
    opacity = Number(opacityInput.value);
    opacityValue.textContent = `${opacity}%`;
    render();
  });
  sizeInput.addEventListener('input', () => {
    size = Number(sizeInput.value);
    sizeValue.textContent = `${size}%`;
    render();
  });
  resetButton.addEventListener('click', () => {
    centerX = width / 2;
    centerY = height / 2;
    render();
    status.textContent = 'Overlay returned to the center of the preview.';
  });

  const canvasPoint = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * width / rect.width,
      y: (event.clientY - rect.top) * height / rect.height
    };
  };
  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    pointerId = event.pointerId;
    dragOffsetX = centerX - point.x;
    dragOffsetY = centerY - point.y;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pointerId !== event.pointerId) return;
    const point = canvasPoint(event);
    centerX = Math.max(0, Math.min(width, point.x + dragOffsetX));
    centerY = Math.max(0, Math.min(height, point.y + dragOffsetY));
    render();
  });
  const finishDrag = (event) => {
    if (pointerId !== event.pointerId) return;
    pointerId = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  };
  canvas.addEventListener('pointerup', finishDrag);
  canvas.addEventListener('pointercancel', finishDrag);

  saveButton.addEventListener('click', () => {
    try {
      const link = document.createElement('a');
      link.download = 'devagya-vastu-floor-plan-overlay.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      status.textContent = 'Preview saved. Attach the image to WhatsApp if you would like to request a paid expert review.';
      emit('overlay_preview_saved', { mode, rotation_degrees: rotation });
      document.dispatchEvent(new CustomEvent('devagya:tool-complete', {
        detail: { tool: 'mandala-overlay' }
      }));
    } catch (error) {
      status.textContent = 'The preview could not be saved. Try another image or browser.';
      console.error('Floor-plan overlay preview could not be exported.', error);
    }
  });

  modeButtons[0].classList.add('active');
  modeButtons[0].setAttribute('aria-pressed', 'true');
  rotationValue.textContent = `${rotation}°`;
  opacityValue.textContent = `${opacity}%`;
  sizeValue.textContent = `${size}%`;
  render();
})();
