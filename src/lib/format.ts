const dateFormatter = new Intl.DateTimeFormat('en', {
	year: 'numeric',
	month: 'long',
	day: 'numeric',
	timeZone: 'UTC',
});
const numberFormatter = new Intl.NumberFormat('en');

export function formatDate(date: Date | string): string {
	return dateFormatter.format(typeof date === 'string' ? new Date(date) : date);
}

export function formatNumber(value: number): string {
	return numberFormatter.format(value);
}
