/**
 * Card Export Utility
 * Pixel-perfect PNG, JPEG, and PDF export for D.Narai Travel and Weather Cards.
 * Uses the browser's native rendering engine via SVG <foreignObject> (modern-screenshot)
 * so Flexbox, Grid, typography, custom fonts, gradients, shadows, and SVGs match the
 * live preview 1:1.
 */

import { domToCanvas } from 'modern-screenshot'
import jsPDF from 'jspdf'

/**
 * Waits for all <img> elements inside the target element to finish loading and decoding.
 */
async function waitForImages(element) {
  if (!element || typeof element.querySelectorAll !== 'function') return

  const images = Array.from(element.querySelectorAll('img'))
  if (images.length === 0) return

  await Promise.all(
    images.map(async (img) => {
      try {
        if (!img.complete) {
          await new Promise((resolve) => {
            const done = () => resolve()
            img.addEventListener('load', done, { once: true })
            img.addEventListener('error', done, { once: true })
            setTimeout(done, 5000)
          })
        }
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => {})
        }
      } catch {
        // Ignore individual image decode failures so export can proceed
      }
    })
  )
}

/**
 * Waits for web fonts, images, and two animation frames so layout is completely settled.
 */
async function waitForRenderReady(element) {
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready
    } catch {
      // Continue if fonts API is unavailable
    }
  }

  await waitForImages(element)

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    await new Promise((resolve) =>
      window.requestAnimationFrame(() => window.requestAnimationFrame(resolve))
    )
  }
}

/**
 * Prepares and captures an HTML element into a pixel-perfect canvas.
 */
export async function captureCardCanvas(
  element,
  { scale = 2, backgroundColor = '#FAF8F4' } = {}
) {
  if (!element) {
    throw new Error('Target card element was not found.')
  }

  await waitForRenderReady(element)

  // Measure the un-transformed layout dimensions of the card itself so parent
  // zoom transforms or responsive scroll containers never stretch or compress it.
  const rect = element.getBoundingClientRect ? element.getBoundingClientRect() : { width: 0, height: 0 }
  const width = element.offsetWidth || Math.round(rect.width) || 540
  const height = element.offsetHeight || Math.round(rect.height) || 720

  const canvas = await domToCanvas(element, {
    width,
    height,
    scale,
    backgroundColor: backgroundColor ?? '#FAF8F4',
    style: {
      margin: '0',
      transform: 'none',
      webkitTransform: 'none',
      transition: 'none',
    },
    font: {
      preferredFormat: 'woff2',
    },
    features: {
      copyScrollbar: false,
      restoreScrollPosition: true,
    },
    fetch: {
      requestInit: {
        mode: 'cors',
        cache: 'force-cache',
      },
    },
  })

  return canvas
}

/**
 * Triggers a browser file download from a canvas without mutating layout.
 */
async function downloadCanvas(canvas, filename, mimeType, quality) {
  if (typeof canvas.toBlob === 'function') {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality))
    if (blob) {
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
      return
    }
  }

  const dataUrl = canvas.toDataURL(mimeType, quality)
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Exports a card element as high-resolution PNG or JPEG image.
 */
export async function exportCardAsImage(
  element,
  { filename = 'DNARAI_Card.png', format = 'png', scale = 2, backgroundColor = '#FAF8F4' } = {}
) {
  const isJpeg = format === 'jpeg' || format === 'jpg'
  // JPEG does not support alpha transparency; guarantee a solid background.
  const resolvedBg = isJpeg ? backgroundColor || '#ffffff' : backgroundColor

  const canvas = await captureCardCanvas(element, { scale, backgroundColor: resolvedBg })
  const mimeType = isJpeg ? 'image/jpeg' : 'image/png'
  const quality = isJpeg ? 0.96 : 1.0

  await downloadCanvas(canvas, filename, mimeType, quality)

  return { filename, width: canvas.width, height: canvas.height }
}

/**
 * Exports a card element as a clean, perfectly aligned PDF document.
 */
export async function exportCardAsPdf(
  element,
  { filename = 'DNARAI_Card.pdf', scale = 2, backgroundColor = '#FAF8F4' } = {}
) {
  const canvas = await captureCardCanvas(element, { scale, backgroundColor })
  const imgData = canvas.toDataURL('image/png', 1.0)

  // Standard card width in pt (approx 540px / 72 * 72)
  const pdfWidth = 540
  const pdfHeight = (canvas.height * pdfWidth) / canvas.width

  // Initialize jsPDF with exact matching dimensions to prevent page clipping or white margins
  const pdf = new jsPDF({
    orientation: pdfHeight > pdfWidth ? 'portrait' : 'landscape',
    unit: 'pt',
    format: [pdfWidth, pdfHeight],
  })

  pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, '', 'FAST')
  pdf.save(filename)

  return { filename, pdfWidth, pdfHeight }
}
