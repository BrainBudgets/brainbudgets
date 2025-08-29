import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mental-health/ui";

export default function Home() {
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6">Therapist Portal</h1>
      <Card>
        <CardHeader>
          <CardTitle>Welcome to the Mental Health App</CardTitle>
          <CardDescription>Manage your patients and appointments</CardDescription>
        </CardHeader>
        <CardContent>
          <Button>Get Started</Button>
        </CardContent>
      </Card>
    </div>
  );
}