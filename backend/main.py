from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import boto3
from datetime import datetime, timedelta, timezone

app = FastAPI(
    title="CloudShield AI",
    description="AI-powered cloud monitoring backend",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

REGION = "ap-south-1"
INSTANCE_ID = "i-04f7a78ac61e8d155"

cloudwatch = boto3.client('cloudwatch', region_name=REGION)
ec2 = boto3.client('ec2', region_name=REGION)


# ── Endpoint 1: Health Check ──────────────────────────────
@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "project": "CloudShield AI",
        "version": "1.0.0"
    }


# ── Endpoint 2: EC2 Instance Status ───────────────────────
@app.get("/instance/status")
def get_instance_status():
    response = ec2.describe_instances(InstanceIds=[INSTANCE_ID])
    instance = response['Reservations'][0]['Instances'][0]
    return {
        "instance_id": INSTANCE_ID,
        "state": instance['State']['Name'],
        "instance_type": instance['InstanceType'],
        "public_ip": instance.get('PublicIpAddress', 'N/A'),
        "launch_time": str(instance['LaunchTime'])
    }


# ── Endpoint 3: CPU Metrics ────────────────────────────────
@app.get("/metrics/cpu")
def get_cpu_metrics():
    response = cloudwatch.get_metric_statistics(
        Namespace='AWS/EC2',
        MetricName='CPUUtilization',
        Dimensions=[{'Name': 'InstanceId', 'Value': INSTANCE_ID}],
        StartTime=datetime.now(timezone.utc) - timedelta(hours=1),
        EndTime=datetime.now(timezone.utc),
        Period=300,
        Statistics=['Average']
    )
    datapoints = sorted(response['Datapoints'], key=lambda x: x['Timestamp'])
    formatted = [
        {
            "time": point['Timestamp'].strftime('%H:%M'),
            "cpu": round(point['Average'], 2)
        }
        for point in datapoints
    ]
    current_cpu = formatted[-1]['cpu'] if formatted else 0
    return {
        "instance_id": INSTANCE_ID,
        "current_cpu": current_cpu,
        "status": "HIGH" if current_cpu > 80 else "NORMAL",
        "datapoints": formatted
    }


# ── Endpoint 4: Memory + Disk (EC2 basic stats) ───────────
@app.get("/metrics/summary")
def get_summary():
    response = cloudwatch.get_metric_statistics(
        Namespace='AWS/EC2',
        MetricName='CPUUtilization',
        Dimensions=[{'Name': 'InstanceId', 'Value': INSTANCE_ID}],
        StartTime=datetime.now(timezone.utc) - timedelta(hours=1),
        EndTime=datetime.now(timezone.utc),
        Period=300,
        Statistics=['Average', 'Maximum']
    )
    datapoints = response['Datapoints']
    if not datapoints:
        return {"error": "No data available yet"}

    avg_cpu = sum(d['Average'] for d in datapoints) / len(datapoints)
    max_cpu = max(d['Maximum'] for d in datapoints)

    return {
        "instance_id": INSTANCE_ID,
        "avg_cpu_1hr": round(avg_cpu, 2),
        "max_cpu_1hr": round(max_cpu, 2),
        "datapoints_count": len(datapoints),
        "health": "HEALTHY" if avg_cpu < 70 else "WARNING" if avg_cpu < 90 else "CRITICAL"
    }
