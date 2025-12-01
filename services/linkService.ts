
export const shortenUrl = async (url: string): Promise<string> => {
  // Simulate API network latency
  await new Promise(resolve => setTimeout(resolve, 800));
  
  // Create a realistic looking short link
  const hash = Math.random().toString(36).substring(2, 7);
  return `https://sflow.ly/${hash}`;
};

export const findUrls = (text: string): string[] => {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  return text.match(urlRegex) || [];
};
