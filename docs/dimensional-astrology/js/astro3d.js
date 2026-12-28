/**
 * Convert tropical longitude (0=Aries point/+X, increasing CCW from above)
 * to a point on the ecliptic plane.
 */
export function longitudeToXY(longitude, radius) {
  const rad = (longitude * Math.PI) / 180;
  return { x: radius * Math.cos(rad), z: radius * Math.sin(rad) };
}

export function signForLongitude(longitude, zodiacOrder) {
  return zodiacOrder[Math.floor(longitude / 30) % 12];
}

export function buildSceneData(apiData, config) {
  const maxHeight = config.scene.timelineMaxHeight ?? 100;

  const dates = apiData.events.map((ev) => new Date(ev.utc_iso || `${ev.date}T00:00:00Z`));
  const minDate = dates[0];
  const maxDate = dates[dates.length - 1];
  const totalSpan = maxDate - minDate; // milliseconds

  const events = apiData.events.map((ev, index) => {
    const eventDate = dates[index];
    const fraction = totalSpan > 0 ? (eventDate - minDate) / totalSpan : 0;
    const y = fraction * maxHeight;
    const positions = {};
    for (const body of config.bodies) {
      const bodyData = ev.bodies[body.id] || {};
      const lon = bodyData.longitude ?? 0;
      positions[body.id] = {
        ...longitudeToXY(lon, body.radius),
        y,
        longitude: lon,
        sign: bodyData.sign || "aries",
      };
    }
    return {
      label: ev.label,
      index,
      y,
      fraction,
      utc_iso: ev.utc_iso,
      ascendant: ev.ascendant,
      bodies: ev.bodies,
      positions,
    };
  });

  const sunPath = events.map((ev) => ({
    x: ev.positions.sun.x,
    y: ev.positions.sun.y,
    z: ev.positions.sun.z,
  }));

  return { events, sunPath, maxHeight };
}
