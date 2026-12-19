import {
  decodeBase64DataUri,
  parseLatestTaskUpdateList,
  parseTaskList,
  validateUpdatePayload,
} from '@/utils/taskParsers';

function validTaskRow() {
  return {
    id: 'booking-1',
    booking_code: 'DM-20261206-001',
    branch_id: 'sukun',
    cat_name: 'Milo',
    service_method: 'drop_off',
    grooming_status: 'waiting',
    booking_date: '2026-12-07',
    time_slot: '09:00-10:00',
    customer_name: 'Farel',
    customer_phone: '08123456789',
    weight_category: 'M_L',
    temperament: 'normal',
  };
}

describe('parseTaskList', () => {
  it('parses valid task rows and optional dispatch/location fields', () => {
    expect(
      parseTaskList([
        {
          ...validTaskRow(),
          dispatch_status: 'assigned',
          pickup_lat: -7.98,
          pickup_lng: 112.63,
        },
      ])
    ).toEqual([
      {
        id: 'booking-1',
        bookingCode: 'DM-20261206-001',
        branchId: 'sukun',
        catName: 'Milo',
        serviceMethod: 'drop_off',
        groomingStatus: 'waiting',
        bookingDate: '2026-12-07',
        timeSlot: '09:00-10:00',
        customerName: 'Farel',
        customerPhone: '08123456789',
        weightCategory: 'M_L',
        temperament: 'normal',
        dispatchStatus: 'assigned',
        pickupCoordinates: { latitude: -7.98, longitude: 112.63 },
      },
    ]);
  });

  it('rejects rows with a missing required field or a field of the wrong type', () => {
    const { customer_name: _customerName, ...missingCustomerName } = validTaskRow();

    expect(parseTaskList([missingCustomerName])).toBeNull();
    expect(parseTaskList([{ ...validTaskRow(), cat_name: 7 }])).toBeNull();
  });

  it('returns an empty list for an empty array', () => {
    expect(parseTaskList([])).toEqual([]);
  });

  it('rejects the whole list when valid and invalid rows are mixed', () => {
    expect(parseTaskList([validTaskRow(), { ...validTaskRow(), branch_id: 'unknown' }])).toBeNull();
  });
});

describe('parseLatestTaskUpdateList', () => {
  it('parses valid update fields', () => {
    expect(
      parseLatestTaskUpdateList([
        {
          temperature_c: 38.5,
          is_temp_normal: true,
          photo_path: 'intake/booking-1.jpg',
          photo_signed_url: 'https://example.test/photo',
          notes: 'Calm during screening',
        },
      ])
    ).toEqual([
      {
        temperatureC: 38.5,
        isTempNormal: true,
        photoPath: 'intake/booking-1.jpg',
        photoSignedUrl: 'https://example.test/photo',
        notes: 'Calm during screening',
      },
    ]);
  });

  it('accepts rows without required fields because update fields are optional', () => {
    expect(parseLatestTaskUpdateList([{}])).toEqual([{}]);
  });

  it('ignores update fields with invalid types while retaining the row', () => {
    expect(
      parseLatestTaskUpdateList([
        {
          temperature_c: '38.5',
          is_temp_normal: 1,
          photo_path: '  ',
          photo_signed_url: false,
          notes: null,
        },
      ])
    ).toEqual([{}]);
  });

  it('returns an empty list for an empty array', () => {
    expect(parseLatestTaskUpdateList([])).toEqual([]);
  });

  it('rejects the whole list when valid and invalid items are mixed', () => {
    expect(parseLatestTaskUpdateList([{ notes: 'Valid row' }, null])).toBeNull();
  });
});

describe('validateUpdatePayload', () => {
  it('accepts a grooming status update when a finite temperature is supplied', () => {
    expect(
      validateUpdatePayload({
        bookingId: 'booking-1',
        groomingStatus: 'bathing',
        temperatureC: 38.5,
      })
    ).toEqual({
      ok: true,
      data: {
        bookingId: 'booking-1',
        groomingStatus: 'bathing',
        temperatureC: 38.5,
      },
    });
  });

  it('rejects a grooming status update without temperature', () => {
    expect(
      validateUpdatePayload({
        bookingId: 'booking-1',
        groomingStatus: 'bathing',
      })
    ).toMatchObject({
      ok: false,
      error: { code: 'CLINICAL_SCREENING_REQUIRED' },
    });
  });

  it('rejects a grooming status update with a non-finite temperature', () => {
    expect(
      validateUpdatePayload({
        bookingId: 'booking-1',
        groomingStatus: 'bathing',
        temperatureC: Number.NaN,
      })
    ).toMatchObject({
      ok: false,
      error: { code: 'INVALID_TASK_UPDATE' },
    });
  });

  it('allows a dispatch status update without temperature', () => {
    expect(
      validateUpdatePayload({
        bookingId: 'booking-1',
        dispatchStatus: 'picked_up',
      })
    ).toEqual({
      ok: true,
      data: {
        bookingId: 'booking-1',
        dispatchStatus: 'picked_up',
      },
    });
  });
});

describe('decodeBase64DataUri', () => {
  it('decodes a valid PNG data URI', () => {
    const decoded = decodeBase64DataUri(
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jzfsAAAAASUVORK5CYII='
    );

    expect(decoded).not.toBeNull();
    expect(decoded?.mimeType).toBe('image/png');
    expect(decoded?.extension).toBe('png');
    expect(Array.from(decoded?.bytes.slice(0, 8) ?? [])).toEqual([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
  });

  it('decodes a valid JPEG data URI', () => {
    const decoded = decodeBase64DataUri(
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDFoooryz7w/9k='
    );

    expect(decoded).not.toBeNull();
    expect(decoded?.mimeType).toBe('image/jpeg');
    expect(decoded?.extension).toBe('jpg');
    expect(Array.from(decoded?.bytes.slice(0, 2) ?? [])).toEqual([0xff, 0xd8]);
  });

  it('rejects corrupt base64 data', () => {
    expect(decodeBase64DataUri('data:image/png;base64,not-valid!')).toBeNull();
  });

  it('rejects a data URI with an unsupported prefix', () => {
    expect(decodeBase64DataUri('data:text/plain;base64,AAAA')).toBeNull();
  });

  it('rejects an empty string', () => {
    expect(decodeBase64DataUri('')).toBeNull();
  });
});
