const dateFormatter = new Intl.DateTimeFormat('en', {
	year: 'numeric',
	month: 'long',
	day: 'numeric',
	timeZone: 'UTC',
});

export function formatDate(date: Date | string): string {
	return dateFormatter.format(typeof date === 'string' ? new Date(date) : date);
}
