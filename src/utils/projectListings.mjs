// Omit these routes and their chronology data while retaining the source records.
const withdrawn = new Set([
	"laptv",
	"usb-box",
	"weemote",
	"glyph-2",
	"node",
	"acer-subwoofer",
	"webtv-pluto",
	"webtv-titan",
	// Both legacy addresses now lead to the names section of D-Command.
	"pro-control-jr",
]);
const pendingMedia = new Set(["sunbeam-toaster", "sunbeam-window-toaster"]);

export function isWithdrawnProject(id) {
	return withdrawn.has(id) || pendingMedia.has(id);
}

export function hasProjectListing(id) {
	return !isWithdrawnProject(id);
}

// Mercury retains its directory entry and search result.
export function hasCareerListing(id) {
	return hasProjectListing(id) && id !== "webtv-mercury";
}

export const isDirectoryRecord = hasProjectListing;
