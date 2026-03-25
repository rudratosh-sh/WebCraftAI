export function useToast() {
  return {
    toast: ({ title, description }: { title: string; description?: string }) => {
      // Simple console log for now - can be replaced with a proper toast library
      console.log('Toast:', title, description);
      alert(title);
    },
  };
}
