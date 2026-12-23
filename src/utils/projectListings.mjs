// Omit these routes and their chronology data while retaining the source records.
const withdrawn = new Set(["laptv", "usb-box", "weemote", "glyph-2", "node"]);
const pendingMedia = new Set(["sunbeam-toaster", "sunbeam-window-toaster"]);

export function isWithdrawnProject(id) {
	return withdrawn.has(id) || pendingMedia.has(id);
}

// Titan is addressable only. Mercury also has an entry in the directory and search.
export function hasProjectListing(id) {
	return !isWithdrawnProject(id) && id !== "webtv-titan";
}

export function hasCareerListing(id) {
	return hasProjectListing(id) && id !== "webtv-mercury";
}

export const isDirectoryRecord = hasProjectListing;
