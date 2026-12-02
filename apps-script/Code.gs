/**
 * Google Apps Script Backend for Custom RSVP & Guest Dashboard
 *
 * Sheet Columns (Row 1 headers):
 * - Timestamp
 * - Your name
 * - Will You Be Joining Us ?
 * - How Many Guests Will be Attending ?
 * - Additional name
 *
 * Deployment:
 * - Execute as: Me
 * - Who has access: Anyone
 * - Optional Script Property: DASHBOARD_KEY (for ?key= secret gating)
 */

var SHEET_NAME = ''; // Leave empty to use the first/active sheet, or set e.g. 'Form Responses 1'

/**
 * Returns a JSON ContentService response.
 */
function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * Resolves the target worksheet.
 */
function getTargetSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (SHEET_NAME) {
    var named = ss.getSheetByName(SHEET_NAME);
    if (named) return named;
  }
  return ss.getSheets()[0];
}

/**
 * Finds the first matching header index using normalized lowercase comparison.
 */
function findHeaderIndex_(headers, candidates) {
  for (var i = 0; i < headers.length; i++) {
    var normalized = String(headers[i] || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
    for (var j = 0; j < candidates.length; j++) {
      if (normalized === candidates[j]) {
        return i;
      }
    }
  }
  return -1;
}

/**
 * Read Endpoint: returns { summary, rows } sorted newest-first.
 */
function doGet(e) {
  try {
    var expectedKey = String(
      PropertiesService.getScriptProperties().getProperty('DASHBOARD_KEY') || ''
    ).trim();
    var providedKey = e && e.parameter && e.parameter.key ? String(e.parameter.key).trim() : '';

    if (expectedKey && providedKey !== expectedKey) {
      return jsonResponse_({
        error: 'Unauthorized: invalid or missing dashboard key.',
        code: 401,
      });
    }

    var sheet = getTargetSheet_();
    if (!sheet) {
      return jsonResponse_({
        summary: { totalResponses: 0, totalGuests: 0, accepted: 0, declined: 0 },
        rows: [],
      });
    }

    var values = sheet.getDataRange().getValues();
    if (!values || values.length <= 1) {
      return jsonResponse_({
        summary: { totalResponses: 0, totalGuests: 0, accepted: 0, declined: 0 },
        rows: [],
      });
    }

    var rawHeaders = values[0].map(function (h) {
      return String(h || '').trim();
    });

    var idxTimestamp = findHeaderIndex_(rawHeaders, ['timestamp']);
    var idxName = findHeaderIndex_(rawHeaders, ['your name', 'name', 'full name']);
    var idxStatus = findHeaderIndex_(rawHeaders, [
      'will you be joining us ?',
      'will you be joining us?',
      'status',
      'attendance',
    ]);
    var idxGuests = findHeaderIndex_(rawHeaders, [
      'how many guests will be attending ?',
      'how many guests will be attending?',
      'guests count',
      'guest count',
      'guests',
    ]);
    var idxAdditional = findHeaderIndex_(rawHeaders, [
      'additional name',
      'additional names',
      'additional guest names',
      'plus one',
    ]);

    var rows = [];
    var accepted = 0;
    var declined = 0;
    var totalGuests = 0;

    for (var r = 1; r < values.length; r++) {
      var row = values[r];
      var nameVal = idxName >= 0 ? String(row[idxName] || '').trim() : '';
      var statusVal = idxStatus >= 0 ? String(row[idxStatus] || '').trim() : '';
      var timestampRaw = idxTimestamp >= 0 ? row[idxTimestamp] : '';
      var additionalVal = idxAdditional >= 0 ? String(row[idxAdditional] || '').trim() : '';
      var guestsRaw = idxGuests >= 0 ? row[idxGuests] : 0;

      // Skip completely blank trailing rows
      if (!nameVal && !statusVal && !timestampRaw && !additionalVal) {
        continue;
      }

      var statusLower = statusVal.toLowerCase();
      var isAccepted = statusLower.indexOf('accept') !== -1;
      var isDeclined = statusLower.indexOf('decline') !== -1;

      var parsedGuests = Number(guestsRaw) || 0;
      if (isDeclined) {
        parsedGuests = 0;
      }

      if (isAccepted) {
        accepted += 1;
        totalGuests += parsedGuests;
      } else if (isDeclined) {
        declined += 1;
      }

      var formattedTimestamp =
        timestampRaw instanceof Date
          ? timestampRaw.toISOString()
          : String(timestampRaw || '').trim();

      rows.push({
        id: r,
        timestamp: formattedTimestamp,
        name: nameVal || 'Guest',
        status: statusVal || 'Pending',
        guestCount: parsedGuests,
        additionalNames: additionalVal,
      });
    }

    rows.reverse();

    return jsonResponse_({
      summary: {
        totalResponses: rows.length,
        totalGuests: totalGuests,
        accepted: accepted,
        declined: declined,
      },
      rows: rows,
    });
  } catch (err) {
    return jsonResponse_({
      error: err && err.message ? err.message : 'Unexpected Apps Script error',
      code: 500,
    });
  }
}

/**
 * Optional Write Endpoint: coexists with doGet(e) for direct JSON/form POST submissions.
 */
function doPost(e) {
  try {
    var sheet = getTargetSheet_();
    if (!sheet) {
      return jsonResponse_({ ok: false, error: 'Target sheet not found.' });
    }

    var payload = {};
    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (jsonErr) {
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    var name = String(payload.name || payload['Your name'] || '').trim();
    var status = String(
      payload.status || payload.attendance || payload['Will You Be Joining Us ?'] || 'Joyfully Accepts'
    ).trim();
    var guestCount =
      status.toLowerCase().indexOf('decline') !== -1
        ? 0
        : Number(payload.guestCount || payload['How Many Guests Will be Attending ?'] || 1) || 0;
    var additional = String(
      payload.additionalNames || payload['Additional name'] || ''
    ).trim();

    if (!name) {
      return jsonResponse_({ ok: false, error: 'Name is required.' });
    }

    sheet.appendRow([new Date(), name, status, guestCount, additional]);

    return jsonResponse_({
      ok: true,
      message: 'RSVP recorded successfully.',
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : 'Failed to save RSVP.',
    });
  }
}
